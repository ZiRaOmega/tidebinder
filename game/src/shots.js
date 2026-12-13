// The scenes behind ?shot=<name>&seed=<n>. Each one builds a real run with the game's own rules,
// plays a few moves forward by script, and freezes the clock where the frame tells the most; the
// loop then paints it and sets window.__shotReady. The same seed always gives the same frame.

import { createRun } from './run.js';
import { startCombat, playCard } from './combat.js';
import { makeCard } from './cards.js';
import { nodeAt } from './map.js';
import { announce } from './render.js';

/** Walks the first road of the map to the room in column `col`, as a player who took that road would have. */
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
  run.deck.push(
    makeCard('pistolSnap', true), makeCard('riptide', true), makeCard('tidalPool', true),
    makeCard('sirenSong'), makeCard('ghostHarpoon'), makeCard('abyssGaze'),
    makeCard('abyssGaze', true), makeCard('coralSpear', true),
  );
  for (const card of run.deck) if (card.id === 'brineSlash' || card.id === 'reefWard' || card.id === 'undertow') card.up = true;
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
  // the creatures show the blows they are about to land, which is the scene worth a screenshot
  for (const enemy of combat.enemies) enemy.moveIndex = 0;
  // the hand the scene shows is drawn from the run's own deck, so the piles still add up to it
  const staged = [
    ['tidalPool', true], ['abyssGaze', false], ['coralSpear', true], ['reefWard', true],
    ['riptide', true], ['pistolSnap', true], ['abyssGaze', true], ['sirenSong', false],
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
    // the frame shows the last blow landing, not the rings of the plays before it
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
