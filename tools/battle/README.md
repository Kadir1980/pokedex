# Battle engine

`battle-engine.js` in the app root is built from `engine.mjs` here: Pokémon Showdown's simulator
(`@pkmn/sim`), `@pkmn/client`, `@pkmn/protocol`, `@pkmn/view` and `@pkmn/data` (all MIT), plus an opponent
that picks its moves like the games' trainers.

    npm install --ignore-scripts @pkmn/sim@0.11.2 @pkmn/client@0.7.5 @pkmn/protocol@0.7.5 @pkmn/view@0.7.5 @pkmn/data@0.11.2 esbuild
    node build.mjs ./node_modules ../../battle-engine.js

The Battle Frontier does not use this engine: its fights run in real time (`frontier-fights.md`, `src/js/features/frontier/fight`).
Only the moves come from Showdown's data, packed into `data/arena-moves.json`:

    node arena_moves.mjs <folder with node_modules/@pkmn/sim>
