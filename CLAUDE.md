# Pokédex: working notes

An ad-free Pokédex web app for the iPhone Home Screen, in English and German. No framework, no
npm: plain HTML, CSS and JavaScript, served by GitHub Pages from `gh-pages` (a mirror of `main`).
`README.md` describes the features and data sources for people; this file is for working on it.

## Where the code lives

The app ships as **one `index.html`**, because it also has to run as a single page inside Claude.
It is written in small parts under `src/` and joined by `tools/build_app.py`:

- `src/index.html`: the page skeleton; `@@STYLES@@` and `@@SCRIPTS@@` mark where the parts go.
- `src/order.txt`: the order the parts are joined in. Every file in `src/styles` and `src/js`
  must be listed there, and the build stops when one is missing.
- `src/styles/*.css`: one file per area of the app.
- `src/js/**/*.js`: pieces of **one** script. They share one scope inside a single
  `{ 'use strict'; ... }` block, so there are no imports: a part can use anything declared in a
  part above it, and code that runs at load time must come after what it uses. Functions are
  hoisted across all parts, so calling a function from a later part inside another function is fine.
- Never edit `index.html` or `files.json` by hand: edit `src/`, then run
  `python3 tools/build_app.py`, and commit `src/`, `index.html` and `files.json` together.
  `python3 tools/build_app.py --check` fails when they are out of date. The "Build app" workflow
  also builds on every push to `main` and publishes to `gh-pages`.

### Script parts (in load order)

| Part | What it holds |
| --- | --- |
| `core/helpers.js` | `$`, `esc`, `pad`, `norm` and other tiny helpers |
| `core/settings-store.js` | `store`: saved settings in localStorage |
| `i18n/strings-en.js`, `i18n/strings-de.js` | all UI text (`T.en`, `T.de`); add every new key to both |
| `i18n/translate.js` | `t()`, number and percent formatting |
| `ui/icons-colors.js` | `ICON` SVGs, type colours `TCOL` |
| `data/starters.js` | starter species per game |
| `data/loading.js` | data globals (`C`, `G`, `GD`, `DE`, `FILES`, maps), `getJSON`, `vq`, loading a game |
| `ui/renderers.js` | sprites and artwork (incl. each game's own sprites), cries, type pills |
| `ui/navigation.js` | `View`, navigation stacks per tab, saving and restoring the screen |
| `ui/taps.js` | tap handling |
| `features/game-picker.js` | game and language picker sheet |
| `features/home.js` | start page |
| `features/champions/page.js` | Pokémon Champions page (season, regulation, meta) |
| `features/champions/as-game.js` | Champions as a selectable game (moves, rules, builds) |
| `features/battle/setup.js` | battle page, Showdown engine worker, opponent choice |
| `features/battle/text-de.js` | German battle text: matches Showdown's English lines to `data/battle-text-de.json` |
| `features/battle/move-fx.js` | move animations: type particles, marks, beams, falls, waves, shields, tints |
| `features/battle/sounds.js` | battle sound effects |
| `features/battle/playback.js` | plays the Showdown log back: text and animations |
| `features/battle/fight.js` | HP boxes, starting the fight, stepping through the turns |
| `features/battle/controls.js` | move buttons, end of battle, what is known about a Pokémon |
| `features/frontier/strings.js` | Battle Frontier: its text, English and German |
| `features/frontier/boons-text.js` | Battle Frontier: names and one-line hints of boons, curses, omens, items and special rooms |
| `features/frontier/arenas-text.js` | Battle Frontier: what the hall of a Gym says, at its door and during the fight |
| `features/frontier/unlocks-text.js` | Battle Frontier: the words of the trophy room |
| `features/frontier/unlocks.js` | Battle Frontier: what can be opened, and what has to happen for it (`FR_LOCKS`), partners to start with (`FR_PARTNERS`); no HTML |
| `features/frontier/boons.js` | Battle Frontier: what boons and curses do, omens, special rooms, deals; no HTML |
| `features/frontier/run.js` | Battle Frontier: the rules of a run (floors from `prog`, rooms, experience, catching, Marts, rewards, records); no HTML |
| `features/frontier/meet-text.js` | Battle Frontier: the stories of the encounters, English and German |
| `features/frontier/meet.js` | Battle Frontier: encounters: who can join where, what is behind it, the test and the Friend Ball; no HTML |
| `features/frontier/map.js` | Battle Frontier: digging a floor, what you can see of it, walking, the secret room |
| `features/frontier/world.js` | Battle Frontier: the map as a pixel-art world: `FR_LANDS`, `frMood()` (what a floor looks like), `frWorld()` paints the ground once, `frLive()` everything that moves |
| `features/frontier/pixels.js` | Battle Frontier: `frBrush()`, what small pixel pictures are painted with |
| `features/frontier/props.js` | Battle Frontier: `frProp()`, the thing each encounter happens at, painted in pixels |
| `features/frontier/pics.js` | Battle Frontier: `frPic()`, a 40 x 40 picture for every boon, curse and badge, and which Pokémon stands for an ability or a move |
| `features/frontier/ambience.js` | Battle Frontier: the sound of each place, field recordings from `snd/air` (`FR_AIR_SND`) |
| `features/frontier/scene.js` | Battle Frontier: `frScene()`, the same land seen from the ground, behind the pages before a fight and events |
| `features/frontier/stage.js` | Battle Frontier: the backdrops of all indoor rooms, drawn as SVG |
| `features/frontier/indoor.js` | Battle Frontier: turns those drawings into pixel pictures and moves what is in them (`FR_ALIVE`) |
| `features/frontier/arenas.js` | Battle Frontier: the hall of every type as it looks from the door (`FR_HALLS`) |
| `features/frontier/fight/text.js` | Battle Frontier, the fights: words, English and German |
| `features/frontier/fight/moves.js` | Battle Frontier, the fights: what a move is in real time (`faMove`, from `data/arena-moves.json`), what special ones do (`FA_DO`) |
| `features/frontier/fight/powers.js` | Battle Frontier, the fights: what abilities and held items do |
| `features/frontier/fight/rules.js` | Battle Frontier, the fights: `faMake()`, `faStep()`: moving, choosing, hitting, sending in; no pictures, so the bot runs it too |
| `features/frontier/fight/halls.js` | Battle Frontier, the fights: the rule of every hall (`FA_HALL`); no pictures |
| `features/frontier/fight/teams.js` | Battle Frontier, the fights: from the run into a fight (`faSetUp`, numbers of the difficulty) and back (`faTold`), the sprite sheets |
| `features/frontier/fight/ground.js` | Battle Frontier, the fights: the floor of every hall and land seen from above, painted once (`FA_FLOORS`) |
| `features/frontier/fight/hall-live.js` | Battle Frontier, the fights: what moves on these floors, and what a hall's rule looks like (`FA_LIVE`) |
| `features/frontier/fight/effects.js` | Battle Frontier, the fights: shots, charges and sparks |
| `features/frontier/fight/view.js` | Battle Frontier, the fights: the camera, the Pokémon, the frame |
| `features/frontier/fight/screen.js` | Battle Frontier, the fights: what lies over the picture and what you touch, the clock, sound, the big moments |
| `features/frontier/doors.js` | Battle Frontier: the pixel wipes between the map and a room |
| `features/frontier/page.js` | Battle Frontier: `frStage()` and the screens of a run, its sheets, the start page banner |
| `features/frontier/rooms.js` | Battle Frontier: the screens of special rooms and deals |
| `features/frontier/box.js` | Battle Frontier: the box, where everybody rests who has no place in the team |
| `features/frontier/trophies.js` | Battle Frontier: the trophy room, and what a run has opened at its end |
| `features/quiz.js` | Who's that Pokémon? |
| `features/pokedex/list.js` | Pokédex list and search |
| `features/pokedex/detail.js` | Pokémon page |
| `features/pokedex/breeding.js`, `shiny.js`, `gimmicks.js` | Pokémon page sections |
| `features/pokedex/encounters.js` | encounter tables and in-game trades |
| `features/pokedex/read-aloud.js` | reads the Pokédex entry aloud |
| `features/moves.js` | moves list and move page |
| `features/counters.js` | counter suggestions for trainers |
| `features/run-tracker.js` | My run state (beaten trainers, level cap) |
| `features/trainers/pictures.js`, `list.js` | trainer sprites, trainer list and pages |
| `features/team/model.js` | saved teams, natures, IV/EV limits, stat formulas |
| `features/team/sheets.js` | editing sheets (moves, nature, EVs…) |
| `features/team/showdown.js` | Showdown import and export |
| `features/team/share.js` | sharing teams as links |
| `features/team/views.js` | team list and team page, battle overview |
| `features/team/catch-chance.js` | catch chance per ball |
| `features/team/damage-check.js` | damage calculator |
| `features/team/compare.js` | comparing two teams |
| `features/items.js` | items and TMs |
| `features/settings/settings.js` | settings page |
| `features/settings/offline.js` | save for offline, update notices |
| `features/ev-training.js` | EV training spots |
| `features/run-overview.js` | My run page |
| `features/places/list.js`, `detail.js` | locations list and place pages |
| `features/abilities.js`, `type-chart.js`, `exclusives.js`, `iv-calculator.js` | tools from the start page |
| `features/pages.js` | natures, about, the `PAGES` table of start page tools |
| `platform/claude-storage.js` | settings storage when running inside Claude |
| `platform/cache-housekeeping.js` | removes old cached files |
| `app/boot.js` | start-up; runs last |

## Data

- `data/*.json` is built by the scripts in `tools/` (see README for sources) and loaded at run time.
  Per game: `game-<g>.json`, `de-game-<g>.json`, `items-<g>.json`, `routes-<g>.json`, `usage-*.json`.
- Item locations: `ap`/`an`/`aq` in `data/items-<g>.json` come from Serebii (`tools/items/fetch_serebii.py`
  then `build_acquisition.py`; the "Item locations" workflow runs both, raw pages live on the
  `serebii-raw` branch). `loc`/`w`/`pl`/`src` are the exact pret spots and shops for Gen 1–3, Pt, HGSS.
- Sounds: `snd/*.mp3` and `snd/air/*.mp3` come from `tools/sounds/build_music.py` (recorded instruments and field recordings,
  see its README); nothing is synthesized in the browser. Credits are on the About page.
- Battle text in German: translations live in `tools/battle/text-de.json` (English template -> German,
  `{POKEMON:dat}`, `{STAT:art}`, `{STAT:acc}`, `{TEAM:dat}` pick the case); `node tools/battle/text_de.mjs`
  rebuilds `data/battle-text-de.json` and lists templates still missing.
- Trainer pictures: `img/trainers.webp` + `data/trainers.json` (sheet cells, `g`: game -> boss name -> cell).
  Gen 1-5 from Smogon's sprite repo; bosses without one get Pokémon Showdown's avatars via the "Trainer
  pictures" workflow (`src`/`cr`: source file and artist per cell; artists are credited on the About page).
- `img/mons.webp` (a small icon of every Pokémon) and `img/classes.webp` (ordinary trainers) come from Smogon's sprite repo:
  `tools/build_icons.py`. Run it again when `data/core.json` gets new Pokémon.
- Walking sprites of the Battle Frontier: `img/walk/<id>.webp`, `data/walk.json` (sizes, frames, shiny colours) and
  `data/walk-credits.json` (artists, shown on the About page: the licence asks for it) are packed by `tools/walk/build_walk.py`
  from a clone of PMDCollab/SpriteCollab (`new`: only what is missing). About 50 species have none; they show their map icon.
  `data/arena-moves.json` comes from `node tools/battle/arena_moves.mjs`.
- `data/champions*.json` are refreshed every six hours by `.github/workflows/champions.yml`;
  the app loads them from raw.githubusercontent.com.
- `sw.js` caches every file listed in `files.json` by hash; that is why `files.json` must be rebuilt.

## Conventions

- Every visible text goes through `t()` with an English and a German string.
- Keep the iOS look: grouped lists, large titles, the type colours as the loud colour.
- Motion lives in `src/styles/motion.css` (page depth, press feedback, sheets, fades, `skeleton()`
  placeholders). When data arrives late, redraw with `refresh(v)`, not `v.render()`.
- Test on a phone-sized screen (390×844) in light and dark mode.
- Battle Frontier: the design is in `tools/battle/frontier-design.md`. After changing a number, run
  `node tools/battle/frontier_sim.mjs`: with `careful` as the last argument a simple bot should get past floor 1 in about
  85% of its runs on Normal, past every later floor in about 70%, and win 1-3%. A saved run lives in `fr.run` (`v: 2`), ranks and the Hall of Fame
  in `fr.meta`.
  `careful` plays like a cautious person (whole floor first, rival last) and shows how hard the big fights are: a rival
  should cost 20-40% of the team's HP, a Gym Leader 30-50%, and the team usually stands two to four levels below the Gym Leader: levels are
  luck (`frGrant`), so a fight must never be worth a fixed number of them. No screen and no label in the mode ever tells a level
  (arrows show who got stronger), and therefore nobody may be useless without the player knowing: the box rolls for levels too,
  and nobody stays more than `FR_LAG` levels behind.
- Battle Frontier rules that are easy to break: whoever faints stays with 0 HP on Normal until a Center, and is gone on the
  harder ranks (`frPerma`; no Revives anywhere), the team is at most `frCap`,
  new Pokémon go through `frJoin`, a move from a book only to whoever `frTakes` it.
- Battle Frontier screens: every room is a place that fills the page (`frStage`), no boxed cards.
- Battle Frontier, the fights: real time, seen from above, designed in `tools/battle/frontier-fights.md`. Rules (`rules.js`,
  `halls.js`, `powers.js`) never touch the page; they tell what happened through `faSay` (`F.ev`), and `screen.js` turns that
  into light and sound. Three of each side at most, one big move at a time, small moves without words. The normal Battle page
  stays turn-based and knows nothing of this. A test can look inside with `page(b, { inside: true })` and `frontierRules`.
- Battle Frontier, getting out: `exit` in `frStage` is the wooden signpost; the button at the top does the same in a room
  and leaves the mode only on the map (`data-back`). Messages go through `frPickup`, never over buttons. Things are touched
  where they lie, the way out is always bottom left and the main action bottom right. Text never explains a rule, a
  chance or a price; items and boons have a catchphrase, like in The Binding of Isaac. Players find out by trying.
- Battle Frontier, a new boon or curse needs a picture in `frPicDraw` that tells what it does without a word; a new
  ability or move needs its Pokémon in `FR_PIC_AB` or `FR_PIC_MV`.
- Battle Frontier, a new encounter: an id in `FR_MEETS`, a sentence in both languages, a picture in `frProp`.
  Large Pokémon go through `frArt()`, which gives them their real height.
- Battle Frontier map: one canvas under transparent room buttons, two CSS pixels per picture pixel. Everything on it is
  painted by code from the floor's `run.map.mood` (rolled in `frMood`), so never store pictures in the run. With reduced
  motion it stands still. A new kind of room needs a picture in `frPlaceArt`, a size in `FR_HIT` and `FR_TALL`,
  and, if it is large, one in `FR_GLADE` (the light on the ground of rooms nobody has been in).
- Battle Frontier, the halls: Gym Leaders and the Elite Four fight in the hall of their type (`frHallOf`), with one rule for
  both sides, in space and time, that the player can do something about. A hall is an entry in `FA_HALL` (the rule), in
  `FA_FLOORS` (the floor), in `FA_LIVE` (what moves and shows the rule) and in `FR_HALLS` (seen from the door), plus its
  sentences in `arenas-text.js`, said with `faSay(F, 'hall', who, key)`. A sentence hints, it never explains.
- Battle Frontier, something new to open: an entry in `FR_LOCKS` with its condition on the numbers in `fr.meta.n`
  (`frCount`, `frDeedsWon`), the thing itself (`FR_PARTNERS`, `FR_MEETS`, `FR_POWERS` or `FR_CHARMS`), a name, a line and a hint in
  both languages, and a picture. Never lock what players already have.
- `tests/smoke.mjs` clicks through the main screens in Chromium; the "App tests" workflow runs it on every
  pull request. Run it locally with `python3 -m http.server 8765` in the repo root and `node tests/smoke.mjs`.
  When a feature changes, update its test.
