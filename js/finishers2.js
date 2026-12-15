// Hundreds of finishers: 28 looks x 20 ways to break apart (Ruby Shatter, Lava Tornado, Galaxy Implosion...)
export const FIN_MOTIONS = [
  ['shatter', 'Shatter', '💥', 40], ['statue', 'Statue', '🗿', 60], ['ascend', 'Ascension', '😇', 70], ['haunt', 'Haunt', '👻', 60],
  ['pixel', 'Pixelate', '👾', 50], ['boom', 'Explosion', '💣', 120], ['tornado', 'Tornado', '🌪️', 150], ['implode', 'Implosion', '🌀', 140],
  ['abduct', 'Abduction', '🛸', 170], ['slice', 'Slice', '🗡️', 90], ['meteor', 'Meteor', '☄️', 200], ['freeze', 'Deep Freeze', '🧊', 130],
  ['dust', 'Dust', '🍂', 160], ['firework', 'Fireworks', '🎆', 150], ['blackhole', 'Black Hole', '🕳️', 220], ['crush', 'Anvil', '🔨', 100],
  ['melt', 'Meltdown', '🫠', 90], ['balloon', 'Balloons', '🎈', 80], ['rocket', 'Liftoff', '🚀', 110], ['bounce', 'Bouncy', '🏀', 45],
];
// look: material kind, color, glow, particle colors, extra price
export const FIN_THEMES = [
  ['ruby', 'Ruby', 'glass', 0xe0115f, 0x400010, [0xff3b6b, 0xffc0d0], 70],
  ['sapphire', 'Sapphire', 'glass', 0x1f5fd6, 0x081a40, [0x4a8cff, 0xcfe0ff], 70],
  ['emerald', 'Emerald', 'glass', 0x2fbf71, 0x063a1c, [0x50ff9a, 0xd0ffe4], 70],
  ['amethyst', 'Amethyst', 'glass', 0x9966cc, 0x2a1240, [0xc08cff, 0xf0e0ff], 80],
  ['diamond', 'Diamond', 'glass', 0xe8fbff, 0x3a6a80, [0xffffff, 0xbff4ff], 220],
  ['obsidian', 'Obsidian', 'gloss', 0x1b1325, 0x000000, [0x6a3dff, 0x222222], 90],
  ['silver', 'Silver', 'metal', 0xc8d0dc, 0x000000, [0xffffff, 0xc0c8d4], 30],
  ['bronze', 'Bronze', 'metal', 0xcd7f32, 0x000000, [0xffb070, 0x8a4a10], 20],
  ['copper', 'Copper', 'metal', 0xc8743a, 0x000000, [0xff9a5a, 0x5fd0b0], 30],
  ['chrome', 'Chrome', 'chrome', 0xf2f6fb, 0x000000, [0xffffff, 0x9ab0c8], 160],
  ['lava', 'Lava', 'neon', 0xff4a12, 0xff2a00, [0xff6a1a, 0xffd23f, 0x2a1a10], 180],
  ['neonpink', 'Neon Pink', 'neon', 0xff2bd6, 0xd0109a, [0xff2bd6, 0xffffff], 120],
  ['neongreen', 'Neon Green', 'neon', 0x39ff14, 0x20b008, [0x39ff14, 0xeaffd0], 120],
  ['toxic', 'Toxic', 'goo', 0x8aff1a, 0x3a8a00, [0x8aff1a, 0x2f5f00], 100],
  ['frost', 'Frost', 'glass', 0xbfefff, 0x1d4f6e, [0xbfefff, 0xffffff], 90],
  ['shadow', 'Shadow', 'ghost', 0x111118, 0x000000, [0x1a1a22, 0x6a3dff], 150],
  ['holy', 'Holy', 'neon', 0xfff4c8, 0xffe7a0, [0xfff6d0, 0xffffff, 0xffd23f], 260],
  ['candy', 'Candy', 'toon', 0xff8ad8, 0x000000, [0xff8ad8, 0xffffff, 0x7fe0ff], 60],
  ['ocean', 'Ocean', 'glass', 0x1e90ff, 0x05305a, [0x5ab8ff, 0xffffff], 80],
  ['sunset', 'Sunset', 'neon', 0xff7e5f, 0xb0306a, [0xff7e5f, 0xffc35f, 0xb04cff], 140],
  ['galaxy', 'Galaxy', 'neon', 0x5b2dff, 0x3a10c0, [0xb04cff, 0x4a8cff, 0xffffff], 320],
  ['glitch', 'Glitch', 'flat', 0x00ffd5, 0x00806a, [0x00ffd5, 0xff2bd6, 0xffffff], 280],
  ['bubblegum', 'Bubblegum', 'toon', 0xffb6e1, 0x000000, [0xffb6e1, 0xffffff], 50],
  ['ink', 'Ink', 'gloss', 0x0b0b0e, 0x000000, [0x0b0b0e, 0x3a3a48], 70],
  ['jade', 'Jade', 'gloss', 0x00a86b, 0x002a18, [0x40e0a0, 0xd0ffe4], 90],
  ['storm', 'Storm', 'neon', 0x6fa8ff, 0x2050c0, [0xbfe6ff, 0xffffff, 0x4a8cff], 200],
  ['sakura', 'Sakura', 'toon', 0xffc0cb, 0x000000, [0xffc0cb, 0xffffff, 0xff8ab0], 90],
  ['pumpkin', 'Pumpkin', 'toon', 0xff7518, 0x000000, [0xff7518, 0x2a1a10, 0xffd23f], 60],
];
export const GEN_FINISHERS = [];
export const FIN_DEF = {};
for (const [mk, mn, emoji, mp] of FIN_MOTIONS) {
  for (const [tk, tn, kind, color, glow, parts, tp] of FIN_THEMES) {
    const id = `fin_${tk}_${mk}`;
    GEN_FINISHERS.push({ id, name: `${tn} ${mn}`, price: mp + tp, keys: true, emoji, color });
    FIN_DEF[id] = { motion: mk, theme: tk, kind, color, glow, parts };
  }
}
