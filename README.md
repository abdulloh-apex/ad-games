# AD GAMES

A free game site made by Abdulloh. Every game runs in the browser on a computer or a phone, with one account, one avatar and one kind of coin (keys) for all of them.

**Play:** https://abdulloh-apex.github.io/ad-games/

- Rift Rush, the arena shooter, is the biggest game. The others are smaller and live in their own folders (`kart/`, `bee/`, `sleigh/`, `archery/`, `chess/` and so on).
- The list of games with their texts is in `gamesinfo.js`, the things in the small shops are in `store/items.js`.
- Small 3D games share one kit: `kit/kit.js`.
- Powder Rush is made by Abdulloh and Henry.
- Who made what, and every licence, is in `CREDITS.md`.

Built with three.js (included in `lib/`, MIT license) and Supabase for accounts and saved things.

## Owner things

Everything that belongs to the owner looks the same in every game, now and later: black, a dark blue outline, a cold blue "void" light, a little white for the atmosphere. Never purple, never gold, and not so dark that you cannot see it. Colours: black `#05070f`, dark blue `#1c3fb8` / `#2348c4`, light `#5b96ff`, white `#dfe9ff`. In stores these things cost 999 trillion keys, the owner has them for free, and bots never use them. In Storm Fists they live in `fists/void.js`; the Owner button is in `owner.js`.

## Skybreak (folder `skybreak/`)
Kick fighting among towers of stone. `base.js` air, haze and the edge between two worlds · `place.js` the arena, breaking towers, craters · `fight.js` poses, hits, combos, how the others think · `cine.js` camera and the power kick · `realm.js` tools of the big attacks (stage, mirror floor, brush, drops, stones, clock) · `w_ink.js` `w_tree.js` `w_chess.js` `w_cube.js` the four big attacks, one file each · `worlds.js` their list · `post.js` light and impact frames · `game.js` the game.
It borrows the body rig, effects, sounds and the dragon of Storm Fists (`fists/rig.js`, `fx.js`, `sound.js`, `models.js`), so test both games when you change those. The workshop is `tools/skybreak/`: `models.py` (Blender: stones, chess pieces, tree, cube) and `textures.py`. For a new big attack write `load()` and `run*(G, a, t)` in its own file and add it to `worlds.js`.

## Storm Fists: the Grand Finals

A Grand Final is a film-like attack on the R key that works with every power. `fists/grand.js` holds the list (`GRAND`) and the host; every attack has its own file `fists/g_*.js` with `load()`, `warm()` and `run*(X, a, t)`. They are written with the stage tools of Skybreak (`skybreak/realm.js`), so changes there need a test of both games. Models come from Blender: `tools/fists/*.py` (needs `pip install bpy`) write `fists/models/*.adm`. For a new one: write the file, add it to `GRAND`, add a `final` item to the "fists" list in `store/items.js` (and a row in the shop table when it costs keys), and put a real in-game picture in `fists/art/<id>.webp`.

The four big attacks of Skybreak (`skybreak/w_*.js`) run here too, through `fists/g_old.js`; `fists/g_comet.js` is the opening of Checkmate that only Storm Fists has. A change in `skybreak/w_*.js` shows up in both games.

Never call `st.at` or `st.tw` inside another `st.at` or `st.tw`: the clock drops events that are added while it runs.

## Apex Drive (folder `drive/`)
Realistic driving on a road that never ends. `path.js` the road, the order of places and the six race maps · `world.js` builds and removes pieces of 96 m · `ground.js` land, asphalt, snow, trees, grass · `props.js` rails, tunnels, bridges, city, stands, signs · `air.js` skies, light, haze, shadows · `look.js` exposure, blur, glow, photo mode · `cars.js` the cars (`SPEC` sizes, `VERS` versions), paint, wheels, lights · `drive.js` how a car drives (numbers of every car are in `TUNE`) · `traffic.js` other cars and rivals · `friends.js` races with friends · `quests.js` quests and medals · `fx.js` `sound.js` · `game.js` the game.
Only car models whose own licence allows it may go in (see `CREDITS.md`). `view.html` is the workshop page: it shows one car at one spot, for example `drive/view.html?at=forest&s=900&car=m6r`. The workshop is `tools/drive/`: `sky.c` `range.c` `dusk.py` (skies and mountains), `tex.py` (materials), `trees.py` `tree1.py` `tree2.py` `cards.py` (Blender trees), `m6a.py` `x5a.py` `cars.py` `carx.py` `cars2.mjs` (cleaning both car models), `kits.py` `props.py` (Blender parts). A new car by somebody else: write its looks and wheels into `newcar.py`, then `all.sh name` does the rest (`pre.mjs` first cut, `bake.py` soft shade, `cars3.mjs` three sizes), and it needs a line in `SPEC`, `VERS`, `TUNE` (drive.js), `CARS` (game.js), `store/items.js` and a price on the server. The Regent is our own: `limshape.py` is its body as one formula, `lim.py` lays windows, lamps, grille and gaps onto it, `all.sh lim` makes the files.

## Storm Wings (folder `wings/`)
Jet race and free flight in one big world. `world.js` land, water, sky, sun shadows · `things.js` forests, city, dam, tunnel, arches · `jet.js` the jets and their paint · `fly.js` how a jet flies and how the others think · `fx.js` fire, vapor, smoke · `look.js` haze, sunbeams, glow · `wonders.js` koi, shark, railway tower, castle · `game.js` the game.
The workshop is `tools/wings/`: `path.py` and `land.c` (route and land), `packland.py`, `ground.c` (materials), `jets.py` (Blender jets), `scenery.py` (Blender buildings and more), `trees.py`, `wonders.py`, and at the end `zip.py`.
