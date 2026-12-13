// A headless player and the self-test. The same rules the screen uses are played with no drawing, so
// a whole run finishes in milliseconds and can be checked for broken states and for balance: how
// often a careful player wins, and how far a random one gets.
// From a terminal: `node game/src/sim.js [how many runs]`.

import { SHOP } from './config.js';
import { CARDS, cardCost } from './cards.js';
import { playCard, endTurn, currentMove } from './combat.js';
import { createRandom } from './random.js';
import { createRun, reachable, enterNode, settleCombat, takeReward, restAction, eventChoose, shopBuy, treasureTake, pickCard, leaveRoom } from './run.js';

/** The damage a creature's move would do to the Tidebinder right now. */
function blow(enemy, combat, base) {
  let damage = base + enemy.statuses.strength;
  if (enemy.statuses.weak > 0) damage = Math.floor(damage * 0.75);
  if (combat.player.statuses.vulnerable > 0) damage = Math.floor(damage * 1.5);
  return damage;
}

/** Every blow the creatures have announced for their next turn, added up. */
function incoming(combat) {
  let total = 0;
  for (const enemy of combat.enemies) {
    if (enemy.dead) continue;
    for (const part of currentMove(enemy).parts) {
      if (part.kind === 'attack') total += blow(enemy, combat, part.n);
      else if (part.kind === 'multi') total += blow(enemy, combat, part.n) * part.times;
    }
  }
  return total;
}

function weakest(combat) {
  const alive = combat.enemies.filter((enemy) => !enemy.dead);
  return (alive.length ? alive.reduce((lowest, enemy) => (enemy.hp < lowest.hp ? enemy : lowest)) : combat.enemies[0]).index;
}

/** What the player thinks a card in hand is worth: a Power first, then what the turn needs. */
function worth(combat, index, danger) {
  const inst = combat.hand[index];
  const def = CARDS[inst.id];
  const cost = cardCost(inst) ?? 0;
  if (def.type === 'power') return 300;
  if (def.type === 'attack') return danger ? 20 + cost * 4 : 200 + cost * 10 + (def.target ? 5 : 0);
  return danger ? 200 + cost * 10 : 20 + cost * 4;
}

function pileCount(combat) {
  return combat.hand.length + combat.draw.length + combat.discard.length + combat.exhaust.length;
}

/** No card may vanish or appear from nowhere: the piles hold what they held, plus any card a creature added. */
function invariant(combat, events, before) {
  const added = events.filter((event) => event.type === 'curse').length;
  if (pileCount(combat) !== before + added) throw new Error(`the piles hold ${pileCount(combat)} cards where ${before + added} were expected`);
  for (const enemy of combat.enemies) if (enemy.hp < 0 || enemy.hp > enemy.maxHp) throw new Error(`${enemy.name} has ${enemy.hp} HP`);
}

/** Plays the battle out: Powers, then whatever this turn needs, and ends the turn when nothing pays. */
export function playBattle(run) {
  const combat = run.room.combat;
  let turns = 0;
  while (!combat.over && turns < 200) {
    for (let guard = 0; guard < 40 && !combat.over; guard += 1) {
      const danger = incoming(combat) > combat.player.block + 2;
      const order = combat.hand
        .map((_, index) => index)
        .filter((index) => { const inst = combat.hand[index]; return !CARDS[inst.id].unplayable && cardCost(inst) <= combat.energy; })
        .sort((a, b) => worth(combat, b, danger) - worth(combat, a, danger));
      if (!order.length) break;
      const before = pileCount(combat);
      const events = playCard(combat, run, order[0], weakest(combat));
      if (!events) break;
      invariant(combat, events, before);
    }
    if (combat.over) break;
    const before = pileCount(combat);
    const events = endTurn(combat, run);
    invariant(combat, events, before);
    turns += 1;
  }
  return combat.over ?? 'stalled';
}

/** Which of the rooms on offer the player would walk into: a rest when hurt, a shop when rich, an elite when strong. */
function chooseNode(run, rng) {
  const options = reachable(run);
  const score = (room) => ({
    rest: run.hp < run.maxHp * 0.7 ? 100 : 40,
    shop: run.gold >= 130 ? 75 : 30,
    elite: run.hp > run.maxHp * 0.8 && run.stats.rooms > 3 ? 65 : 0,
    treasure: 80,
    event: 50,
    battle: 35,
    boss: 10,
  })[room.type] ?? 0;
  const best = Math.max(...options.map(score));
  return rng.pick(options.filter((room) => score(room) === best));
}

/** One whole run, played by a careful player, until the boss falls or the Tidebinder does. */
export function runOne(seed) {
  const rng = createRandom(seed ^ 0x6c8e9cf5);
  const run = createRun(seed);
  for (let steps = 0; !run.over && steps < 400; steps += 1) {
    if (run.screen === 'map') {
      enterNode(run, chooseNode(run, rng).id);
    } else if (run.screen === 'combat') {
      playBattle(run);
      settleCombat(run);
    } else if (run.screen === 'reward') {
      const wanted = run.room.cards.findIndex((card) => CARDS[card.id].type === 'power' || CARDS[card.id].rarity !== 'common');
      takeReward(run, wanted >= 0 && run.deck.length < 24 ? wanted : null);
    } else if (run.screen === 'event') {
      let chosen = false;
      for (const index of rng.shuffle(run.room.event.options.map((_, index) => index))) {
        if (eventChoose(run, index)) {
          chosen = true;
          break;
        }
      }
      if (!chosen) throw new Error('no option of an event could be chosen');
      if (run.overlay === 'remove') pickCard(run, rng.pick(run.deck.filter((card) => card.id === 'silt' || card.id === 'brineSlash')).uid ?? rng.pick(run.deck).uid);
    } else if (run.screen === 'rest') {
      if (run.hp < run.maxHp * 0.7) restAction(run, 'heal');
      else {
        restAction(run, 'upgrade');
        const upgradable = run.deck.filter((card) => !card.up && !CARDS[card.id].unplayable);
        if (run.overlay === 'upgrade' && upgradable.length) pickCard(run, rng.pick(upgradable).uid);
        else leaveRoom(run);
      }
    } else if (run.screen === 'shop') {
      if (run.deck.length < 22) {
        const stock = run.room.cards.findIndex((item) => !item.sold && run.gold >= item.price && (CARDS[item.card.id].rarity !== 'common' || run.deck.length < 18));
        if (stock >= 0) shopBuy(run, 'card', stock);
      }
      if (run.gold >= 160) {
        const relic = run.room.relics.findIndex((item) => !item.sold && run.gold >= item.price);
        if (relic >= 0) shopBuy(run, 'relic', relic);
      }
      if (!run.room.removal.used && run.gold >= 160) {
        const junk = run.deck.find((card) => card.id === 'silt' || (!card.up && card.id === 'brineSlash'));
        if (junk && shopBuy(run, 'remove', 0)) pickCard(run, junk.uid);
      }
      leaveRoom(run);
    } else if (run.screen === 'treasure') {
      treasureTake(run, rng.int(0, run.room.relics.length - 1));
    } else {
      throw new Error(`stuck on screen ${run.screen}`);
    }
    if (run.hp < 0 || run.hp > run.maxHp || run.gold < 0) throw new Error(`impossible state: ${run.hp}/${run.maxHp} HP, ${run.gold} Gold`);
  }
  return run;
}

export function runSelfTest(count = 24) {
  const tally = { runs: count, victories: 0, defeats: 0, unfinished: 0, errors: [] };
  let rooms = 0;
  let turns = 0;
  for (let seed = 1; seed <= count; seed += 1) {
    try {
      const run = runOne(seed);
      tally[run.over === 'victory' ? 'victories' : run.over === 'defeat' ? 'defeats' : 'unfinished'] += 1;
      rooms += run.stats.rooms;
      turns += run.stats.turns;
    } catch (error) {
      tally.errors.push(`seed ${seed}: ${error.message}`);
    }
  }
  return { ...tally, meanRooms: +(rooms / count).toFixed(1), meanTurns: +(turns / count).toFixed(1) };
}

if (typeof process !== 'undefined' && process.argv?.[1]?.endsWith('sim.js')) {
  console.log(JSON.stringify(runSelfTest(Number(process.argv[2]) || 24), null, 1));
}
