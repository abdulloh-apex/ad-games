import { LOOKS } from './looks.js';
import { PLAYER_AURAS, playerAura } from './auras.js';
import { NEW_WRAPS, EMOTES, FINISHERS } from './items2.js';
import { GEN_EMOTES } from './emotes2.js';
import { GEN_FINISHERS } from './finishers2.js';
const OLD_EMO = { em_wave: '👋', em_dance: '🕺', em_flex: '💪', em_laugh: '😂', em_spin: '🌀', em_sit: '🪑', em_salute: '🫡', em_clap: '👏', em_robot: '🤖', em_shuffle: '🦶', em_backflip: '🤸', em_crown: '👑' };
for (const e of EMOTES) if (!e.emoji) e.emoji = OLD_EMO[e.id];
EMOTES.push(...GEN_EMOTES);
FINISHERS.push(...GEN_FINISHERS);
// Everything that can be owned. Prices must match the rv_items table on the server.
import { WEAPONS, NAMED_SKINS } from './weapons.js';
import { NEW_SKINS, RESKINNED } from './skins2.js';
import { AV_ITEMS, AV_DEFAULT, AV_BY_ID, AV_SLOTS } from './avatar.js';
export const SLOTS = ['PRIMARY', 'SECONDARY', 'MELEE', 'UTILITY'];
export const WEAPON_ITEMS = [
  { id: 'rifle', slot: 0, price: 0 }, { id: 'burst', slot: 0, price: 250 }, { id: 'shotgun', slot: 0, price: 400 },
  { id: 'sniper', slot: 0, price: 600 }, { id: 'minigun', slot: 0, price: 900 }, { id: 'rpg', slot: 0, price: 1200 },
  { id: 'pistol', slot: 1, price: 0 }, { id: 'uzi', slot: 1, price: 300 }, { id: 'revolver', slot: 1, price: 350 },
  { id: 'knife', slot: 2, price: 0 }, { id: 'katana', slot: 2, price: 300 }, { id: 'scythe', slot: 2, price: 550 },
  { id: 'grenade', slot: 3, price: 0 }, { id: 'flashbang', slot: 3, price: 300 }, { id: 'medkit', slot: 3, price: 400 }, { id: 'satchel', slot: 3, price: 500 },
  // more weapons (prices already in keys)
  ...[['bow', 0, 45], ['crossbow', 0, 55], ['paintball', 0, 40], ['energy', 0, 65], ['gunblade', 0, 55], ['flamethrower', 0, 60], ['glauncher', 0, 70], ['distortion', 0, 75], ['lynx', 0, 50], ['starstaff', 0, 65], ['glacier', 0, 90],
    ['slingshot', 1, 25], ['spray', 1, 20], ['shorty', 1, 30], ['flaregun', 1, 35], ['daggers', 1, 35], ['epistols', 1, 40], ['exogun', 1, 50], ['freezeray', 1, 50], ['gategun', 1, 80],
    ['fists', 2, 0], ['axe', 2, 55], ['chainsaw', 2, 60], ['trowel', 2, 45], ['spear', 2, 55], ['shield', 2, 60], ['maul', 2, 70],
    ['smoke', 3, 25], ['molotov', 3, 35], ['jumppad', 3, 40], ['warhorn', 3, 40], ['warpstone', 3, 45], ['tripmine', 3, 50], ['elixir', 3, 40]].map(([id, slot, price]) => ({ id, slot, price, keys: true })),
  // gift-only: only the owner can give these from the admin panel
  { id: 'voidedge', slot: 0, price: 1000000000, keys: true, top: true }, { id: 'shadowreaper', slot: 2, price: 1000000000, keys: true, top: true },
];
export const OUTFITS = [
  { id: 'o_default', name: 'Default', price: 0, skin: 0xf5cd30, shirt: 0x2f8fea, pants: 0x2b3445 },
  { id: 'o_ad', name: "Abdulloh's Avatar", price: 4995e12, keys: true, top: true, ad: true, block: true, skin: 0x14151a, shirt: 0x14151a, pants: 0x14245c, look: { skin: 'sk_3', face: 'f_smile', hat: 'h_ad', faceAcc: 'fa_ad', shirt: 's_ad', pants: 'p_ad', shoes: 'sh_ad' }, desc: 'The full block body with real cloth, floating hat and glasses. All black, dark blue edges.' },
  { id: 'o_nemesis', name: 'Hell Nemesis', price: 9500, keys: true, fix: true, top: true, aura: 'pa_nemesis', scale: 1.08, skin: 0x1d1530, shirt: 0x1b1626, pants: 0x17131f, look: { skin: 'sk_void', face: 'f_nemesis', hat: 'h_nemesis', shirt: 's_nemesis', pants: 'p_nemesis', back: 'b_nemesis', shoes: 'sh_shadow' }, desc: 'A block knight from the void: horned helm, spiked shoulders, a torn cloak and a black void aura.' },
  { id: 'o_reaper', name: 'Grim Reaper', price: 7000, keys: true, fix: true, top: true, scale: 1.04, skin: 0xe6dfcc, shirt: 0x16161b, pants: 0x16161b, look: { skin: 'sk_bone', face: 'f_skull', hat: 'h_hood', shirt: 's_robe', pants: 'p_robe', back: 'b_reaperscythe' }, desc: 'A block skeleton in a dark hood and robe, with a scythe on the back. The scythe is for looks only.' },
  { id: 'o_noob', name: 'Classic Noob', price: 150, skin: 0xf5cd30, shirt: 0x0d69ac, pants: 0x4b974b },
  { id: 'o_shadow', name: 'Shadow', price: 300, skin: 0x3a3a3a, shirt: 0x141414, pants: 0x1e1e1e },
  { id: 'o_lava', name: 'Lava', price: 400, skin: 0xff7a1a, shirt: 0x9b1c1c, pants: 0x2a0d0d },
  { id: 'o_frost', name: 'Frost', price: 400, skin: 0xc6ecff, shirt: 0x4fb6f0, pants: 0x1e4f9a },
  { id: 'o_royal', name: 'Royal', price: 600, skin: 0xffd9b8, shirt: 0x6a1b9a, pants: 0xe8b830 },
  { id: 'o_gold', name: 'Golden', price: 1000, skin: 0xffc83d, shirt: 0xe0a419, pants: 0xb8860b, metal: true },
  { id: 'o_galaxy', name: 'Galaxy', price: 1500, skin: 0x9d8cff, shirt: 0x24186b, pants: 0x0d0b2e, glow: 0x3b2aa8 },
  // full-look bundles (Dec 18): hair, hat, clothes and more in one, bought with keys
  ...[
    ['o_strawberry', 'Strawberry Milk', 90, { skin: 'sk_1', face: 'f_kawaii', hair: 'hr_wavy_blonde', hat: 'h_pearls', neck: 'n_pearls', shirt: 's_cami_blush', pants: 'p_baggy_sky' }],
    ['o_cloud', 'Cloud Cutie', 90, { skin: 'sk_2', face: 'f_happy', hair: 'hr_spacebuns_platinum', hat: 'h_clips', shirt: 's_babytee_snow', pants: 'p_warmers_denim' }],
    ['o_beach', 'Island Day', 80, { skin: 'sk_4', face: 'f_grin', hair: 'hr_wavy_dark', hat: 'h_hibiscus_snow', shirt: 's_cami_sky', pants: 'p_baggy_denim' }],
    ['o_pastel', 'Cocoa Curls', 90, { skin: 'sk_5', face: 'f_kawaii', hair: 'hr_pigtails_dark', hat: 'h_bow_blush', shirt: 's_gingham_rose', pants: 'p_warmers_mocha' }],
    ['o_sunny', 'Retro Flip', 80, { skin: 'sk_3', face: 'f_smile', hair: 'hr_flip_brown', hat: 'h_headband_yellow', shirt: 's_knit_sage', pants: 'p_warmers_blush' }],
    ['o_emo', 'Midnight Emo', 120, { skin: 'sk_1', face: 'f_smug', eyes: 'ey_red', hair: 'hr_emo_black', neck: 'n_chains', shirt: 's_zipgrunge_ink', pants: 'p_chainjeans_ink' }],
    ['o_skullcap', 'Skull Cap', 100, { skin: 'sk_2', face: 'f_cool', hair: 'hr_wavy_platinum', hat: 'h_skullbeanie_ash', shirt: 's_denimtop_denim', pants: 'p_warmers_ash' }],
    ['o_horns', 'Shadow Horns', 150, { skin: 'sk_8', face: 'f_evil', eyes: 'ey_purple', hair: 'hr_emo_black', hat: 'h_ramhorns', neck: 'n_chains', back: 'b_bat', shirt: 's_zipgrunge_charcoal', pants: 'p_ripped_ink' }],
    ['o_greyhood', 'Grey Hoodie', 100, { skin: 'sk_2', face: 'f_sleepy', hair: 'hr_wolf_white', faceAcc: 'fa_nerd', neck: 'n_chains', shirt: 's_zipgrunge_snow', pants: 'p_chainjeans_ink' }],
    ['o_rocker', 'Rocker', 100, { skin: 'sk_3', face: 'f_smug', hair: 'hr_wolf_black', hat: 'h_headphones', neck: 'n_choker', shirt: 's_skulltee_ink', pants: 'p_ripped_denim' }],
    ['o_street', 'Striped Sweater', 90, { skin: 'sk_6', face: 'f_cool', hair: 'hr_emo_dark', shirt: 's_stripesweater_denim', pants: 'p_baggy_denim' }],
    ['o_silver', 'Silver Fox', 100, { skin: 'sk_2', face: 'f_smug', hair: 'hr_wolf_silver', faceAcc: 'fa_aviators', neck: 'n_chains', shirt: 's_knit_charcoal', pants: 'p_cargo2_ash' }],
    ['o_bubble', 'Bubble Braids', 90, { skin: 'sk_6', face: 'f_happy', hair: 'hr_braids_black', hat: 'h_clips', shirt: 's_cami_snow', pants: 'p_cargo2_khaki' }],
    ['o_softgirl', 'Soft Girl', 90, { skin: 'sk_1', face: 'f_kawaii', hair: 'hr_halfup_blonde', hat: 'h_bow_snow', neck: 'n_pearls', shirt: 's_cardigan_blush', pants: 'p_baggy_sky' }],
    ['o_stargirl', 'Star Girl', 90, { skin: 'sk_2', face: 'f_wink', hair: 'hr_hime_black', hat: 'h_glasseson', shirt: 's_startee_snow', pants: 'p_baggy_denim' }],
    ['o_beret', 'Beret Goth', 110, { skin: 'sk_1', face: 'f_smug', hair: 'hr_hime_black', hat: 'h_beret_charcoal', neck: 'n_choker', shirt: 's_cardigan_ink', pants: 'p_cargo2_ash' }],
    ['o_cozy', 'Cozy Knit', 90, { skin: 'sk_4', face: 'f_smile', hair: 'hr_wavy_brown', hat: 'h_beret_cream', shirt: 's_knit_cream', pants: 'p_warmers_mocha' }],
    ['o_lilac', 'Lilac Dream', 90, { skin: 'sk_1', face: 'f_kawaii', hair: 'hr_spacebuns_lilac', hat: 'h_bow_lilac', shirt: 's_gingham_lilac', pants: 'p_warmers_ash' }],
    ['o_nightshift', 'Night Shift', 110, { skin: 'sk_3', face: 'f_cool', hair: 'hr_emo_black', hat: 'h_skullbeanie_ink', neck: 'n_chains', shirt: 's_skulltee_charcoal', pants: 'p_cargo2_ink' }],
    ['o_frostwolf', 'Frost Wolf', 110, { skin: 'sk_2', face: 'f_smug', eyes: 'ey_ice', hair: 'hr_wolf_platinum', neck: 'n_choker', shirt: 's_zipgrunge_ash', pants: 'p_ripped_ink' }],
  ].map(([id, name, price, look]) => ({ id, name, price, keys: true, look, skin: 0xffe0bd, shirt: 0xffffff, pants: 0x22252c })),
  ...LOOKS,
];
export const WRAPS = [
  { id: 'w_none', name: 'Factory', price: 0, color: 0xffffff },
  { id: 'w_ice', name: 'Glacier', price: 300, color: 0x9fe3ff },
  { id: 'w_toxic', name: 'Toxic', price: 300, color: 0x86ff5a, glow: 0x123d05 },
  { id: 'w_rose', name: 'Rose', price: 300, color: 0xff8fc4 },
  { id: 'w_gold', name: 'Gold', price: 600, color: 0xffd23f, metal: true },
  { id: 'w_void', name: 'Void', price: 900, color: 0x9a7bff, glow: 0x2a1060 },
  { id: 'w_camo', name: 'Woodland Camo', price: 500, pattern: 'camo' },
  { id: 'w_zebra', name: 'Zebra', price: 600, pattern: 'zebra', scale: 2.6 },
  { id: 'w_carbon', name: 'Carbon Fiber', price: 600, pattern: 'carbon', scale: 5, metal: true },
  { id: 'w_tiger', name: 'Tiger', price: 700, pattern: 'tiger', scale: 2.6 },
  { id: 'w_candy', name: 'Candy Cane', price: 700, pattern: 'candy', scale: 2.5 },
  { id: 'w_ocean', name: 'Deep Ocean', price: 800, pattern: 'ocean', scale: 2.4 },
  { id: 'w_leopard', name: 'Leopard', price: 900, pattern: 'leopard', scale: 2.8 },
  { id: 'w_damascus', name: 'Damascus Steel', price: 1000, pattern: 'damascus', scale: 2.2, metal: true },
  { id: 'w_circuit', name: 'Circuit', price: 1100, pattern: 'circuit', scale: 2.6, glow: 0.9 },
  { id: 'w_lava', name: 'Molten', price: 1200, pattern: 'lava', scale: 2.4, glow: 1.1 },
  { id: 'w_rainbow', name: 'Rainbow', price: 1300, pattern: 'rainbow', scale: 1.4 },
  { id: 'w_galaxy', name: 'Galaxy', price: 1500, pattern: 'galaxy', scale: 2.2, glow: 0.8 },
];
WRAPS.push(...NEW_WRAPS, { id: 'w_owner', name: "Abdulloh's Crown", price: 99999, keys: true, pattern: 'owner', scale: 2.4, metal: true, owner: true });
// Season 1 "Frostfall" battle pass rewards (never sold, only from the pass)
export const BP_WRAPS = [
  { id: 'w_s1_snowcamo', name: 'Snowdrift Camo', pattern: 'camo', pal: ['#e8f6ff', '#9cc9e8', '#5b8db8', '#ffffff'] },
  { id: 'w_s1_peppermint', name: 'Peppermint', pattern: 'stripes', pal: ['#ffffff', '#e8243a'] },
  { id: 'w_s1_icehex', name: 'Ice Hex', pattern: 'hex', pal: ['#bdf3ff', '#2b7fb8'], metal: true },
  { id: 'w_s1_winternight', name: 'Winter Night', pattern: 'stars', pal: ['#0b1a3a', '#e8f8ff'], glow: 0.5 },
  { id: 'w_s1_aurora', name: 'Aurora', pattern: 'grad', pal: ['#3cff9e', '#3a7bff', '#b04cff'], glow: 0.4 },
  { id: 'w_s1_blueflame', name: 'Blue Flames', pattern: 'flames', pal: ['#0c1a33', '#3aa8ff', '#d8f4ff'], glow: 0.5 },
  { id: 'w_s1_frostmarble', name: 'Frost Marble', pattern: 'marble', pal: ['#eefaff', '#7fb8d8'], metal: true },
  { id: 'w_s1_icicle', name: 'Icicle', pattern: 'stripes', pal: ['#dff7ff', '#5fb8e8'], metal: true },
  { id: 'w_s1_champion', name: 'Frostfall Champion', pattern: 'marble', pal: ['#ffffff', '#ffd23f'], metal: true, glow: 0.7 },
].map((w) => ({ ...w, price: 99999, keys: true, bp: 1 }));
WRAPS.push(...BP_WRAPS);
// weapon mastery level 10 unlocks a golden "Mastered" wrap for that weapon (given by the server, never sold)
export const MASTERY = [10, 25, 50, 100, 175, 275, 400, 550, 750, 1000];
export const masteryOf = (kills) => { let l = 0; for (const t of MASTERY) if (kills >= t) l++; return l; };
for (const w of WEAPON_ITEMS) if (!w.gift && !w.top) WRAPS.push({ id: 'mw_' + w.id, name: 'Mastered ' + WEAPONS[w.id].name.charAt(0) + WEAPONS[w.id].name.slice(1).toLowerCase(), price: 99999, keys: true, color: 0xffd23f, metal: true, glow: 0x3a2400, mastery: w.id });
export { EMOTES, FINISHERS };
// weapon skins: special object skins (Chancla knife, Snowflake daggers, Keytana...) + a Pixel version of every weapon
export const SKINS = NAMED_SKINS.map(([weapon, theme, name, price]) => ({ id: `ws_${weapon}_${theme}`, weapon, theme, name: RESKINNED[theme] || name, price, keys: true, fresh: !!RESKINNED[theme] }));
for (const [weapon, theme, name, price] of NEW_SKINS) SKINS.push({ id: `ws_${weapon}_${theme}`, weapon, theme, name, price, keys: true, set: true, fresh: true });
// the Bug Net is a gift-only skin for the Reaper (scythe): it works the same, it only looks different
// Shadow Sniper: gift-only (only the owner can give it), worth 10 million coins
SKINS.push({ id: 'ws_sniper_umbra', weapon: 'sniper', theme: 'umbra', name: 'Shadow Sniper', price: 10000000, gift: true });
SKINS.push({ id: 'ws_scythe_bugnet', weapon: 'scythe', theme: 'bugnet', name: 'Bug Net', price: 99999, keys: true, gift: true });
for (const w of WEAPON_ITEMS) if (!w.gift && !w.top) SKINS.push({ id: `ws_${w.id}_pixel`, weapon: w.id, theme: 'pixel', name: `Pixel ${WEAPONS[w.id].name.charAt(0) + WEAPONS[w.id].name.slice(1).toLowerCase()}`, price: 75, keys: true });
// theme lines: every weapon in six looks, from Common to Mythic. The rarer ones glow, move, leave a trail and some have their own draw and inspect
export const THEME_LINES = [['camo', 'Camo', 12], ['toxic', 'Toxic', 30], ['circuit', 'Circuit', 60], ['inferno', 'Inferno', 100], ['aurora', 'Aurora', 110], ['galaxy', 'Galaxy', 160]];
for (const [t, label, price] of THEME_LINES) for (const w of WEAPON_ITEMS) if (!w.gift && !w.top) SKINS.push({ id: `ws_${w.id}_${t}`, weapon: w.id, theme: t, name: `${label} Finish · ${WEAPONS[w.id].name.charAt(0) + WEAPONS[w.id].name.slice(1).toLowerCase()}`, price, keys: true, line: t, finish: true });
// auras: glowing effects around your weapons
export const AURAS = [['fire', 'Fire Aura', 120, 0xff6a1a], ['ice', 'Frost Aura', 120, 0x7fe0ff], ['electric', 'Electric Aura', 150, 0xfff04a], ['shadow', 'Shadow Aura', 150, 0x8a2be2],
  ['galaxy', 'Galaxy Aura', 180, 0xc04cff], ['rainbow', 'Rainbow Aura', 200, 0xff3bd0], ['gold', 'Golden Aura', 250, 0xffd23f], ['toxic', 'Toxic Aura', 200, 0x8dff2a], ['lava', 'Lava Aura', 240, 0xff4a10], ['ocean', 'Ocean Aura', 240, 0x2f9dff], ['sakura', 'Blossom Aura', 260, 0xff8fc4], ['plasma', 'Plasma Aura', 280, 0xff4ae0], ['void', 'Void Aura', 400, 0xff2a50]].map(([k, name, price, color]) => ({ id: 'au_' + k, kind: k, name, price, color, keys: true }));
AURAS.push({ id: 'au_s1_blizzard', kind: 'blizzard', name: 'Blizzard Aura', price: 99999, color: 0xe8f8ff, keys: true, bp: 1 }, { id: 'au_s1_aurora', kind: 'aurora', name: 'Northern Lights Aura', price: 99999, color: 0x3cff9e, keys: true, bp: 1 });
// player auras: around your whole body (AVATAR tab)
export { PLAYER_AURAS, playerAura };
export const auraById = (id) => AURAS.find((a) => a.id === id) || null;
export const skinTheme = (skins, key) => { const id = skins && skins[key]; return id && id.startsWith('ws_') ? id.split('_').pop() : null; };
export const ALL_ITEMS = [...WEAPON_ITEMS, ...OUTFITS, ...WRAPS, ...AV_ITEMS, ...EMOTES, ...FINISHERS, ...SKINS, ...AURAS, ...PLAYER_AURAS];
// charms are given out by the owner; the list comes from the server
export const CHARMS = {};
export const charmById = (id) => CHARMS[id] || null;
// the game's money is KEYS (prices were designed in coins: 10 coins = 1 key)
for (const it of new Set(ALL_ITEMS)) if (it.price > 0 && !it.keys) { it.price = Math.max(1, Math.floor((it.price + 5) / 10)); it.keys = true; }
for (const it of new Set(ALL_ITEMS)) if (it.price > 0 && it.price < 9999 && !WEAPONS[it.id] && !it.set && !it.fix) it.price *= 5;
// FAIR PRICES (Dec 22): a match gives about 5 keys, so a small thing costs 2 or 3 matches, a legendary skin about 20. The server's rv_items table uses the same rule.
export function fairPrice(id, p) {
  if (!(p > 0) || (p >= 9999 && !id.startsWith('pet_')) || WEAPONS[id]) return p;
  if (p === 5000 && id.startsWith('ws_')) return 750; // the Royal Key set
  const pre = id.split('_')[0], n = pre === 'ws' || pre === 'w' ? p / 20 : pre === 'em' || pre === 'fin' || pre === 'sh' || pre === 'an' || pre === 'pet' ? p / 50 : pre === 'au' ? p / 40 : (p * 6) / 100;
  return Math.max(2, Math.round(n)) * 5;
}
for (const it of new Set(ALL_ITEMS)) if (!it.set && !it.fix) it.price = fairPrice(it.id, it.price);
// PRICE BOOK 2 (Dec 23): keys are counted in play time. A normal player gets about 200 keys an hour plus the daily gift,
// so a simple thing is a few wins, something special is an evening, and the biggest things take a week or two.
// A bundle always costs a third less than its parts. The very expensive things (a million and more) are never touched here.
const OLD_PACK = { an_bubbly: 300, an_zombie: 350, an_robot: 450, an_stylish: 550, an_toon: 600, an_ninja: 700, an_hero: 1000, an_levitate: 1200 };
const neat = (n) => (n < 60 ? Math.round(n / 5) * 5 : n < 250 ? Math.round(n / 10) * 10 : n < 1000 ? Math.round(n / 50) * 50 : Math.round(n / 100) * 100);
const book2 = (it, p) => {
  if (!(p > 0) || p >= 9999 || it.fix || WEAPONS[it.id]) return p;
  const id = it.id, k = id.split('_')[0]; if (OLD_PACK[id]) return OLD_PACK[id];
  if (k === 'pet') return neat(150 + p * 5); if (k === 'au') return neat(p * 4);
  return Math.max(10, neat(0.5 * Math.pow(p, 1.35)));
};
for (const it of new Set(ALL_ITEMS)) { it.p1 = it.price; it.p2 = book2(it, it.price); }
for (const o of OUTFITS) if (o.look && !o.fix && o.price > 0 && o.price < 9999) { let s = 0; for (const id of Object.values(o.look)) { const i = AV_BY_ID[id]; if (i && i.p2 > 0 && i.p2 < 9999) s += i.p2; } o.p2 = Math.max(100, neat(s * 0.66)); }
export let BOOK = 1; try { BOOK = (window.__adBook || +localStorage.getItem('ad_book')) === 2 ? 2 : 1; } catch { BOOK = window.__adBook === 2 ? 2 : 1; }
const turn = () => { for (const it of new Set(ALL_ITEMS)) it.price = BOOK === 2 ? it.p2 : it.p1; for (const c of CASES) c.price = BOOK === 2 ? c.p2 : c.p1; };
// the server says which book is open, so the shop always shows what it really charges
export function setBook(v) { v = v === 2 ? 2 : 1; if (v === BOOK) return; BOOK = v; try { localStorage.setItem('ad_book', String(v)); } catch {} turn(); dispatchEvent(new Event('ad-prices')); }
addEventListener('ad-book', (e) => setBook(e.detail));
export const isRoyal = (it) => !!it && it.p1 >= 700 && it.p1 < 9999 && String(it.id).startsWith('ws_');
// a price in words a player understands: a win gives about 12 keys, a normal day with the daily gift about 500
export const inWins = (p) => { if (!(p > 0) || p >= 9999) return ''; const w = Math.max(1, Math.round(p / 12)); return p <= 500 ? `about ${w} ${w === 1 ? 'win' : 'wins'}` : `about ${Math.max(2, Math.round(p / 500))} days of playing`; };
export const fmtPrice = (n) => (n >= 1e15 ? +(n / 1e15).toFixed(2) + 'Q' : n >= 1e12 ? +(n / 1e12).toFixed(2) + 'T' : n >= 1e9 ? +(n / 1e9).toFixed(1) + 'B' : n >= 1e6 ? +(n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? Math.round(n / 1e3) + 'K' : String(n));
export const CASES = [
  { id: 'skin', name: 'Skin Case', p1: 50, p2: 120, price: 50, desc: 'A random wrap, skin or finish. Finishes only come from here!', color: '#7b3fe4', pool: (it) => (it.id.startsWith('w_') && it.id !== 'w_none') || (!!it.weapon && !isRoyal(it)) },
  { id: 'avatar', name: 'Avatar Case', p1: 15, p2: 40, price: 15, desc: 'A random avatar item', color: '#2f7be0', pool: (it) => /^(sk|f|hr|h|fa|n|b|s|p)_/.test(it.id) },
  { id: 'hat', name: 'Hat Box', p1: 15, p2: 40, price: 15, desc: 'A random hat', color: '#d9662b', pool: (it) => it.id.startsWith('h_') },
];
turn();
export function rarity(price) {
  if (BOOK === 2) return price >= 1e6 ? ['Godly', 'r6'] : price >= 3500 && price < 9999 ? ['Royal', 'r7'] : price >= 900 ? ['Mythic', 'r5'] : price >= 400 ? ['Legendary', 'r4'] : price >= 180 ? ['Epic', 'r3'] : price >= 70 ? ['Rare', 'r2'] : ['Common', 'r1'];
  return price >= 1e6 ? ['Godly', 'r6'] : price >= 700 && price < 9999 ? ['Royal', 'r7'] : price >= 180 ? ['Mythic', 'r5'] : price >= 110 ? ['Legendary', 'r4'] : price >= 60 ? ['Epic', 'r3'] : price >= 30 ? ['Rare', 'r2'] : ['Common', 'r1'];
}
export const priceOf = (id) => (ALL_ITEMS.find((i) => i.id === id) || { price: 0 }).price;

const KEY = 'rv_equip';
export const Equip = Object.assign(
  { loadout: ['rifle', 'pistol', 'knife', 'grenade'], outfit: 'o_default', wrap: 'w_none', wraps: {}, skins: {}, aura: 'none', paura: 'none', avatar: { ...AV_DEFAULT, skin: 'sk_3', hair: 'hr_buzz_brown', shirt: 's_plain_indigo', pants: 'p_plain_charcoal' }, finisher: 'none', charm: 'none', emotes: ['em_wave'] },
  (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })()
);
export function saveEquip() { try { localStorage.setItem(KEY, JSON.stringify(Equip)); } catch {} window.dispatchEvent(new Event('rv-equip')); }
export const myLook = () => ({ av: { ...Equip.avatar }, outfit: Equip.outfit });
export const Owned = new Set(ALL_ITEMS.filter((i) => i.price === 0).map((i) => i.id));
export function setOwned(list) {
  for (const id of list || []) Owned.add(id);
  // the Bug Net used to be its own weapon: now it is a skin for the Reaper (scythe)
  if (Owned.has('bugnet')) { Owned.add('scythe'); Owned.add('ws_scythe_bugnet'); }
  if (Equip.loadout.includes('bugnet')) { Equip.loadout = Equip.loadout.map((id) => (id === 'bugnet' ? 'scythe' : id)); Equip.skins = { ...(Equip.skins || {}), scythe: 'ws_scythe_bugnet' }; }
  // drop anything equipped that is not owned (e.g. a different device)
  Equip.loadout = Equip.loadout.map((id, s) => (Owned.has(id) ? id : WEAPON_ITEMS.find((w) => w.slot === s && w.price === 0).id));
  if (!Owned.has(Equip.outfit)) Equip.outfit = 'o_default';
  if (!Owned.has(Equip.wrap)) Equip.wrap = 'w_none';
  Equip.wraps = Equip.wraps && typeof Equip.wraps === 'object' ? Equip.wraps : {};
  for (const k in Equip.wraps) if (!Owned.has(Equip.wraps[k])) delete Equip.wraps[k];
  Equip.skins = Equip.skins && typeof Equip.skins === 'object' ? Equip.skins : {};
  for (const k in Equip.skins) if (!Owned.has(Equip.skins[k])) delete Equip.skins[k];
  if (Equip.finisher !== 'none' && !Owned.has(Equip.finisher)) Equip.finisher = 'none';
  if (Equip.charm !== 'none' && !Owned.has(Equip.charm)) Equip.charm = 'none';
  if (!Equip.paura || (Equip.paura !== 'none' && !(playerAura(Equip.paura) && Owned.has(Equip.paura)))) Equip.paura = 'none';
  if (!Equip.aura || (Equip.aura !== 'none' && !Owned.has(Equip.aura))) Equip.aura = 'none';
  Equip.avatar = { ...AV_DEFAULT, ...(Equip.avatar || {}) };
  for (const s of AV_SLOTS) { const id = Equip.avatar[s]; if (id !== 'none' && (!AV_BY_ID[id] || !Owned.has(id))) Equip.avatar[s] = AV_DEFAULT[s]; }
  const m = Equip.avatar.mix;
  if (m) { if (typeof m !== 'object' || m.b !== Equip.outfit) delete Equip.avatar.mix; else for (const s of AV_SLOTS) if (m[s] && m[s] !== 'none' && !Owned.has(m[s])) delete m[s]; }
}
// ---- bundles can be mixed: every part of a worn bundle can be swapped without taking the bundle off
export const wornBundle = () => (Equip.outfit && Equip.outfit !== 'o_default' ? outfitById(Equip.outfit) : null);
// a plain colour bundle only owns the skin, shirt and pants; a full look owns every slot except pet and moves
const mixSlot = (s) => { const b = wornBundle(); return !!b && (b.look ? s !== 'pet' && s !== 'anim' && s !== 'leg' && s !== 'legL' : s === 'skin' || s === 'shirt' || s === 'pants'); };
const mixNow = () => { const a = Equip.avatar; if (!a.mix || a.mix.b !== Equip.outfit) a.mix = { b: Equip.outfit }; return a.mix; };
export const isMixed = (s) => { const m = Equip.avatar.mix; return mixSlot(s) && !!m && m.b === Equip.outfit && !!m[s]; };
// the item now worn in a slot ('none' = empty, null = the bundle's own colours)
export function wornIn(s) {
  if (!mixSlot(s)) return Equip.avatar[s];
  if (isMixed(s)) return Equip.avatar.mix[s];
  const b = wornBundle();
  return b.look ? b.look[s] || AV_DEFAULT[s] : null;
}
export function wear(s, id) { if (mixSlot(s)) mixNow()[s] = id; else Equip.avatar[s] = id; }
export function unmix(s) { const m = Equip.avatar.mix; if (m) { if (s) delete m[s]; else delete Equip.avatar.mix; } }
export const canUnmix = (s) => mixSlot(s);
export function wearBundle(id) { if (Equip.outfit !== id) unmix(); Equip.outfit = id; }
export const outfitById = (id) => OUTFITS.find((o) => o.id === id) || OUTFITS[0];
export const wrapById = (id) => WRAPS.find((o) => o.id === id) || WRAPS[0];
// the skin a weapon uses: its own pick, else the "all weapons" wrap
export const wrapFor = (key, wraps, wrap) => wrapById((wraps && wraps[key]) || (wrap && wrap.id) || wrap || 'w_none');
