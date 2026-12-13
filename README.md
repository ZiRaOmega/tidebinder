# tidebinder

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/ZiRaOmega/tidebinder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/ZiRaOmega/tidebinder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

Tidebinder is a complete roguelike deckbuilder that runs in a desktop browser from plain static
files: a branching map of eight rooms on the Drowned Shoals, turn-based card battles with enemy
intents, relics, shops, events, rest rooms and a Leviathan at the end. Everything — the sea, the
creatures, the cards and the sound — is drawn and synthesised from code, with no library and no
network request.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 and play. `main.ts` is the entrypoint: it copies `game/` and
`screenshots/` to `$MAKEFUN_OUTPUT_DIR` (or `/output`) and writes the dossier the judge reads.
`node tools/sim.mjs 40` plays forty headless runs and reports how they ended; `node tools/edgecases.mjs` checks the rules' edge cases; `node tools/shoot.mjs` (with `node serve.ts` running) recaptures the screenshots; `node tools/playtest.mjs` plays the game in a real browser through real clicks.

---

<sub>Entered on [make.fun](https://make.fun/?ref=tkdvgdkp&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
