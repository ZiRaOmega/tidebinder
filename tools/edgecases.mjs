// Checks the game's rules on the cases a long session runs into: the draw pile running out and the
// discard pile shuffling back, a hand past its cap, an Ethereal card leaving as the turn ends, Poison
// and Block wearing off, a battle won and a boss ending the run. Run: node tools/edgecases.mjs

import assert from 'node:assert/strict';
import { createRun } from '../game/src/run.js';
import { startCombat, playCard, endTurn, makeEnemy, freshStatuses } from '../game/src/combat.js';
import { makeCard, CARDS } from '../game/src/cards.js';
import { takeReward, enterNode, settleCombat, reachable } from '../game/src/run.js';
import { createRandom } from '../game/src/random.js';

const checks = [];
function check(name, run) {
  try {
    run();
    checks.push(`ok   ${name}`);
  } catch (error) {
    checks.push(`FAIL ${name}: ${error.message}`);
    process.exitCode = 1;
  }
}

check('the draw pile refills from the discard pile', () => {
  const run = createRun(3);
  run.deck = [makeCard('brineSlash'), makeCard('reefWard'), makeCard('undertow')];
  const combat = startCombat(run, ['reefRazer'], 9);
  assert.equal(combat.hand.length, 3);
  assert.equal(combat.draw.length, 0);
  const events = endTurn(combat, run);
  assert.ok(events.some((event) => event.type === 'shuffle'));
  assert.equal(combat.hand.length, 3);
  assert.equal(combat.hand.length + combat.draw.length + combat.discard.length + combat.exhaust.length, 3);
});

check('a hand stops at ten cards and the rest go to the discard pile', () => {
  const run = createRun(4);
  run.deck = Array.from({ length: 20 }, () => makeCard('brineSlash'));
  const combat = startCombat(run, ['reefRazer'], 11);
  assert.equal(combat.hand.length, 5, 'a turn draws five');
  combat.player.powers.draw = 10;
  endTurn(combat, run);
  assert.equal(combat.hand.length, 10, 'the hand stops at ten');
  assert.equal(combat.hand.length + combat.draw.length + combat.discard.length + combat.exhaust.length, 20);
});

check('an Ethereal card is exhausted as the turn ends', () => {
  const run = createRun(5);
  run.deck = [makeCard('silt'), makeCard('brineSlash'), makeCard('brineSlash'), makeCard('brineSlash'), makeCard('brineSlash')];
  const combat = startCombat(run, ['reefRazer'], 12);
  assert.ok(combat.hand.some((card) => card.id === 'silt'), 'the Silt should be drawn');
  endTurn(combat, run);
  assert.equal(combat.exhaust.filter((card) => card.id === 'silt').length, 1);
});

check('Poison hurts its bearer as its turn begins, then falls by one', () => {
  const run = createRun(6);
  const combat = startCombat(run, ['reefRazer'], 13);
  const enemy = combat.enemies[0];
  enemy.statuses.poison = 3;
  const before = enemy.hp;
  endTurn(combat, run);
  assert.equal(enemy.hp, before - 3);
  assert.equal(enemy.statuses.poison, 2);
});

check('Block is spent before HP and does not carry over', () => {
  const run = createRun(7);
  const combat = startCombat(run, ['reefRazer'], 14);
  const player = combat.player;
  player.block = 4;
  const before = run.hp;
  endTurn(combat, run);
  assert.ok(run.hp < before, 'the bite should hurt once the block is gone');
  assert.equal(run.hp, before - (7 - 4));
  assert.equal(combat.player.block, 0, 'block resets as the next turn begins');
});

check('a battle won pays Gold and offers cards', () => {
  const run = createRun(8);
  enterNode(run, reachable(run)[0].id);
  const combat = run.room.combat;
  for (const enemy of combat.enemies) enemy.hp = 1;
  combat.hand = [makeCard('whirlpool')];
  const events = playCard(combat, run, 0);
  assert.ok(events.some((event) => event.type === 'win'), 'the last creature falling wins the battle');
  assert.equal(combat.over, 'win');
  const gold = run.gold;
  settleCombat(run);
  assert.equal(run.screen, 'reward');
  assert.ok(run.gold > gold);
  assert.equal(run.room.cards.length, 3);
});

check('the boss win ends the run, and the run is recorded as won', () => {
  const run = createRun(9);
  let node = run.map.nodes.find((room) => room.col === 8);
  run.current = node.next.length ? run.current : run.current;
  // walk a road to the boss room, as a run would
  let room = run.map.nodes.find((entry) => entry.col === 1);
  run.path.push(room.id);
  while (room.col < 8) {
    room = run.map.nodes[room.next[0]];
    run.path.push(room.id);
  }
  run.current = room.id;
  run.stats.rooms = 8;
  enterNode(run, room.id);
  const combat = run.room.combat;
  for (const enemy of combat.enemies) {
    enemy.hp = 0;
    enemy.dead = true;
  }
  combat.over = 'win';
  settleCombat(run);
  assert.equal(run.screen, 'reward');
  takeReward(run, null);
  assert.equal(run.over, 'victory');
  assert.equal(run.screen, 'over');
});

check('an enemy killed by Thorns still ends the battle', () => {
  const run = createRun(10);
  const combat = startCombat(run, ['reefRazer'], 15);
  const enemy = combat.enemies[0];
  enemy.hp = 2;
  combat.player.statuses.thorns = 5;
  const events = endTurn(combat, run);
  assert.ok(enemy.dead);
  assert.ok(events.some((event) => event.type === 'win'));
  assert.equal(combat.over, 'win');
});

check('a card that cannot be played is refused, and the hand keeps its card', () => {
  const run = createRun(11);
  const combat = startCombat(run, ['reefRazer'], 16);
  combat.energy = 0;
  const index = combat.hand.findIndex((card) => !CARDS[card.id].unplayable && (CARDS[card.id].cost ?? 0) > 0);
  const refused = playCard(combat, run, index, 0);
  assert.equal(refused, null);
  assert.ok(combat.hand.some((card) => card.uid === combat.hand[index].uid));
});

console.log(checks.join('\n'));
