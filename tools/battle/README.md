# Battle engine

`battle-engine.js` in the app root is built from `engine.mjs` here: Pokémon Showdown's simulator
(`@pkmn/sim`), `@pkmn/client`, `@pkmn/protocol`, `@pkmn/view` and `@pkmn/data` (all MIT), plus an opponent
that picks its moves like the games' trainers.

    npm install --ignore-scripts @pkmn/sim@0.11.2 @pkmn/client@0.7.5 @pkmn/protocol@0.7.5 @pkmn/view@0.7.5 @pkmn/data@0.11.2 esbuild
    node build.mjs ./node_modules ../../battle-engine.js

`arenas.mjs` holds the rules of the Battle Frontier's halls. It hooks into the battle's own events, so it works in every
generation; the lines it writes into the log (`|arena|...`) are shown by `src/js/features/frontier/arenas.js`.
