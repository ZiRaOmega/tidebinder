// Plays a whole run to the end without a browser: the same rules the page uses, with a careful
// player, and a summary of what the run did. Run: node tools/runlog.mjs [seed]

import { runOne } from './sim.mjs';

const seed = Number(process.argv[2]) || 7;
const run = runOne(seed);
console.log(JSON.stringify({
  seed,
  ended: run.over,
  rooms: run.stats.rooms,
  battles: run.stats.battles,
  elites: run.stats.elites,
  turns: run.stats.turns,
  cardsPlayed: run.stats.cardsPlayed,
  hp: `${run.hp}/${run.maxHp}`,
  gold: run.gold,
  goldEarned: run.stats.goldEarned,
  deck: run.deck.length,
  relics: run.relics,
  path: run.path,
}, null, 1));
