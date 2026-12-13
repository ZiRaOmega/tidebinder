// The scenes behind ?shot=<name>: a real run played a few moves in, then frozen.
import { createRun, enterNode } from './run.js';
import { startCombat, playCard } from './combat.js';
import { makeCard } from './cards.js';
import { nodeAt } from './map.js';
import { announce } from './render.js';

function walkTo(run, col) {
  let room = run.map.nodes.find((entry) => entry.col === 1);
  run.path.push(room.id);
  while (room.col < col) {
    room = nodeAt(run.map, room.next[0]);
    run.path.push(room.id);
  }
  run.current = room.id;
  run.stats.rooms = room.col;
}

/** A run a few rooms in: wounded, richer, with relics, bound cards and new cards won along the way. */
function dressRun(run) {
  run.gold = 87;
  run.hp = 61;
  run.relics.push('heartCoral', 'sharkTooth', 'urchinCrown', 'leechStone');
  run.deck = [
    makeCard('brineSlash', true), makeCard('brineSlash', true), makeCard('brineSlash'),
    makeCard('reefWard', true), makeCard('reefWard'), makeCard('undertow'),
    makeCard('eelJab', true), makeCard('riptide', true), makeCard('coralSpear', true),
    makeCard('pistolSnap', true), makeCard('tidalPool', true), makeCard('abyssGaze'),
    makeCard('abyssGaze', true), makeCard('grimCurrent'), makeCard('currentShift'),
    makeCard('urchinGuard', true), makeCard('sirenSong'), makeCard('ghostHarpoon'),
  ];
  run.stats.battles = 3;
  run.stats.turns = 27;
  run.stats.goldEarned = 122;
}

/** A battle in its fourth turn: three cards already played this turn, the last of them still landing. */
function openBattle(run, seed) {
  const combat = startCombat(run, ['barnacleBrute', 'mireWisp', 'saltHarpy'], seed + 11);
  run.room = { type: 'combat', kind: 'battle', combat };
  run.screen = 'combat';
  run.map.nodes[run.current].type = 'battle';
  for (const enemy of combat.enemies) enemy.moveIndex = 0;
  const staged = [
    ['tidalPool', true], ['abyssGaze', false], ['coralSpear', true], ['reefWard', true],
    ['riptide', true], ['pistolSnap', true], ['sirenSong', false], ['eelJab', true],
  ];
  const everywhere = [...combat.hand, ...combat.draw];
  const hand = [];
  for (const [id, up] of staged) {
    const card = everywhere.find((entry) => entry.id === id && Boolean(entry.up) === up && !hand.includes(entry));
    if (card) hand.push(card);
  }
  combat.hand = hand;
  combat.draw = everywhere.filter((card) => !hand.includes(card));
  const events = [...playCard(combat, run, 0), ...playCard(combat, run, 0, 0), ...playCard(combat, run, 0, 0)];
  for (const enemy of combat.enemies) if (enemy.index === 0) enemy.statuses.poison = 3;
  return events;
}

/** Stages the scene `name` on `app` and freezes its clock. */
export function stageShot(app, name, seed) {
  const run = createRun(seed);
  dressRun(run);
  app.run = run;
  app.hasSave = false;
  app.screen = 'game';
  app.fx.length = 0;
  app.log.length = 0;
  app.clock = 0;
  if (name === 'cover') {
    walkTo(run, 4);
    announce(app, openBattle(run, seed), run.room.combat);
    app.fx = app.fx.filter((effect) => !['shake', 'cast', 'ring'].includes(effect.kind) && !(effect.kind === 'text' && effect.text.startsWith('Vulnerable')));
    const last = app.fx.reduce((latest, effect) => Math.max(latest, effect.at), 0);
    app.frozen = last + 0.1;
  } else if (name === 'deck') {
    walkTo(run, 4);
    openBattle(run, seed);
    run.overlay = 'deck';
    app.frozen = 1.3;
  } else if (name === 'map') {
    walkTo(run, 3);
    run.screen = 'map';
    app.frozen = 1.1;
    app.fx.length = 0;
  } else if (name === 'boss') {
    // the last room: the Leviathan at half health, a deck of late cards, and a turn in hand
    walkTo(run, 8);
    run.relics.push('moonConch', 'barnacleAegis', 'tideBell');
    run.deck.push(makeCard('typhoon'), makeCard('heartOfTide', true), makeCard('reefFrenzy'), makeCard('depthCharge'), makeCard('urchinGuard', true));
    run.hp = 38;
    run.maxHp = 74;
    const combat = startCombat(run, ['drownedLeviathan'], seed + 23);
    run.room = { type: 'combat', kind: 'boss', combat };
    run.screen = 'combat';
    combat.player.statuses.strength = 3;
    combat.player.statuses.thorns = 4;
    combat.player.powers.energy = 1;
    combat.player.block = 18;
    combat.enemies[0].hp = 96;
    combat.enemies[0].statuses.strength = 3;
    combat.enemies[0].statuses.vulnerable = 2;
    combat.enemies[0].statuses.poison = 4;
    combat.enemies[0].moveIndex = 1;
    // five cards in hand, as the turn would deal them
    const everywhere = [...combat.hand, ...combat.draw];
    const wanted = [['typhoon', false], ['reefFrenzy', true], ['tidalReckoning', true], ['urchinGuard', true], ['tidalPool', true]];
    const inHand = [];
    for (const [id, up] of wanted) {
      const card = everywhere.find((entry) => entry.id === id && Boolean(entry.up) === up && !inHand.includes(entry));
      if (card) inHand.push(card);
      else inHand.push(makeCard(id, up));
    }
    combat.hand = inHand;
    combat.energy = 4;
    app.clock = 0;
    app.frozen = 1.15;
  } else if (name === 'shop') {
    // the market a run reaches with money in hand: cards, relics and a price to weigh
    walkTo(run, 5);
    run.map.nodes[run.current].type = 'shop';
    run.gold = 214;
    enterNode(run, run.current);
    app.frozen = 1.05;
  } else if (name === 'victory') {
    walkTo(run, 8);
    run.relics.push('moonConch', 'barnacleAegis', 'tideBell');
    run.deck.push(makeCard('typhoon'), makeCard('heartOfTide', true), makeCard('urchinGuard', true), makeCard('depthCharge'));
    run.over = 'victory';
    run.screen = 'over';
    run.room = null;
    run.stats = { rooms: 8, battles: 6, turns: 64, elites: 1, cardsPlayed: 153, goldEarned: 212 };
    run.gold = 143;
    run.hp = 23;
    app.frozen = 0.8;
  } else {
    app.screen = 'title';
    app.frozen = 1;
  }
}
