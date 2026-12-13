// The rules of a battle, with no drawing and no browser in it: turn order, Energy, the draw, hand,
// discard and exhaust piles, statuses, what the cards do and how the creatures act on their intents.
// Every action returns the events it caused, in order, for the screen to animate and the log to show.

import { START } from './config.js';
import { CARDS, cardCost, cardValues, makeCard } from './cards.js';
import { ENEMIES } from './enemies.js';
import { RELICS } from './relics.js';
import { createRandom } from './random.js';

/** Every status a fighter can carry, with how the screen names and draws it. `good` ones help. */
export const STATUS_INFO = {
  strength: { label: 'Strength', icon: 'strong', good: true },
  thorns: { label: 'Thorns', icon: 'thorns', good: true },
  poison: { label: 'Poison', icon: 'drop' },
  weak: { label: 'Weak', icon: 'weak' },
  vulnerable: { label: 'Vulnerable', icon: 'vulnerable' },
  frail: { label: 'Frail', icon: 'frail' },
};
/** Statuses that fall by 1 at the end of the fighter's own turn. */
const WEARING = ['weak', 'vulnerable', 'frail', 'thorns'];
/** The statuses that hurt their bearer: what Cleansing Current washes away. */
const DEBUFFS = ['weak', 'vulnerable', 'frail', 'poison'];

export function freshStatuses() {
  const statuses = {};
  for (const key of Object.keys(STATUS_INFO)) statuses[key] = 0;
  return statuses;
}

export function makeEnemy(id, index, rng) {
  const def = ENEMIES[id];
  const hp = rng.int(def.hp[0], def.hp[1]);
  return { id, index, name: def.name, hp, maxHp: hp, block: 0, statuses: freshStatuses(), moveIndex: 0, step: 0, dead: false };
}

/** The move a creature shows next: the next step of the order its definition lists. */
function chooseMove(enemy) {
  const order = ENEMIES[enemy.id].sequence;
  enemy.moveIndex = order[enemy.step % order.length];
  enemy.step += 1;
}

export function currentMove(enemy) {
  return ENEMIES[enemy.id].moves[enemy.moveIndex];
}

export function startCombat(run, enemyIds, seed) {
  const rng = createRandom(seed);
  const enemies = enemyIds.map((id, index) => makeEnemy(id, index, rng));
  const combat = {
    rng, turn: 0, energy: 0, energyMax: START.energy, maxEnergy: START.energy, played: 0,
    player: { block: 0, statuses: freshStatuses(), powers: {} },
    hand: [], draw: [], discard: [], exhaust: [],
    enemies, over: null,
  };
  combat.draw = rng.shuffle(run.deck.map((card) => ({ ...card })));
  for (const enemy of enemies) chooseMove(enemy);
  for (const id of run.relics) {
    const relic = RELICS[id];
    if (relic.hook === 'startStrength') combat.player.statuses.strength += relic.n;
    if (relic.hook === 'startThorns') combat.player.statuses.thorns += relic.n;
    if (relic.hook === 'startVuln') for (const enemy of enemies) enemy.statuses.vulnerable += relic.n;
  }
  startPlayerTurn(combat, run, true, []);
  return combat;
}

function startPlayerTurn(combat, run, first, ev) {
  const player = combat.player;
  combat.turn += 1;
  combat.played = 0;
  player.block = 0;
  if (player.statuses.poison > 0) {
    suffer(combat, run, ev, null, player.statuses.poison);
    player.statuses.poison -= 1;
    if (run.hp <= 0) return lose(run, combat, ev);
  }
  let energy = combat.maxEnergy + (player.powers.energy ?? 0);
  for (const id of run.relics) if (RELICS[id].hook === 'energy') energy += RELICS[id].n;
  if (first) for (const id of run.relics) if (RELICS[id].hook === 'firstEnergy') energy += RELICS[id].n;
  combat.energy = energy;
  combat.energyMax = energy;
  ev.push({ type: 'turn', turn: combat.turn, energy });
  if (player.powers.strength) player.statuses.strength += player.powers.strength;
  if (player.powers.nextBlock) {
    player.block += player.powers.nextBlock;
    ev.push({ type: 'block', amount: player.powers.nextBlock });
    delete player.powers.nextBlock;
  }
  if (player.powers.weakAll) {
    for (const enemy of combat.enemies) {
      if (enemy.dead) continue;
      enemy.statuses.weak += player.powers.weakAll;
      ev.push({ type: 'status', side: 'enemy', index: enemy.index, key: 'weak', amount: player.powers.weakAll });
    }
  }
  let cards = START.draw + (player.powers.draw ?? 0);
  for (const id of run.relics) if (RELICS[id].hook === 'draw') cards += RELICS[id].n;
  drawCards(combat, cards, ev);
}

/** Plays the card at `handIndex` on the enemy at `targetIndex`, and returns what it caused, or null if it may not be played so. */
export function playCard(combat, run, handIndex, targetIndex) {
  const inst = combat.hand[handIndex];
  if (!inst || combat.over) return null;
  const def = CARDS[inst.id];
  const cost = cardCost(inst);
  if (cost === null || cost > combat.energy) return null;
  const target = def.target ? combat.enemies[targetIndex] : null;
  if (def.target && (!target || target.dead)) return null;

  const ev = [];
  combat.energy -= cost;
  combat.played += 1;
  run.stats.cardsPlayed += 1;
  combat.hand.splice(handIndex, 1);
  ev.push({ type: 'play', id: inst.id, up: inst.up, cost });
  def.act(makeHelper(combat, run, ev), target, cardValues(def, inst.up));
  (def.type === 'power' || def.exhaust ? combat.exhaust : combat.discard).push(inst);
  if (def.type === 'power') for (const id of run.relics) if (RELICS[id].hook === 'onPower') gainBlock(combat, ev, RELICS[id].n);
  checkWin(combat, ev);
  return ev;
}

/** Ends the Tidebinder's turn: the creatures act, then the next turn begins. Returns what it caused. */
export function endTurn(combat, run) {
  if (combat.over) return null;
  const ev = [];
  const player = combat.player;
  ev.push({ type: 'endTurn' });
  for (const inst of combat.hand) (CARDS[inst.id].ethereal ? combat.exhaust : combat.discard).push(inst);
  combat.hand.length = 0;
  for (const key of WEARING) if (player.statuses[key] > 0) player.statuses[key] -= 1;
  for (const id of run.relics) if (RELICS[id].hook === 'endBlock') gainBlock(combat, ev, RELICS[id].n);
  if (player.powers.endBlock) gainBlock(combat, ev, player.powers.endBlock);

  for (const enemy of combat.enemies) {
    if (combat.over) break;
    if (enemy.dead) continue;
    enemy.block = 0;
    if (enemy.statuses.poison > 0) {
      suffer(combat, run, ev, enemy, enemy.statuses.poison);
      enemy.statuses.poison -= 1;
    }
    if (enemy.dead) continue;
    ev.push({ type: 'move', index: enemy.index, label: currentMove(enemy).label });
    for (const part of currentMove(enemy).parts) {
      if (part.kind === 'attack') strike(combat, run, ev, enemy, player, attackPower(enemy, player, part.n));
      else if (part.kind === 'multi') for (let hit = 0; hit < part.times && !combat.over; hit += 1) strike(combat, run, ev, enemy, player, attackPower(enemy, player, part.n));
      else if (part.kind === 'block') enemy.block += part.n;
      else if (part.kind === 'buff') enemy.statuses[part.status] += part.n;
      else if (part.kind === 'debuff') player.statuses[part.status] += part.n;
      else if (part.kind === 'heal') enemy.hp = Math.min(enemy.maxHp, enemy.hp + part.n);
      else if (part.kind === 'curse') {
        for (let copy = 0; copy < part.n; copy += 1) combat.discard.push(makeCard(part.card));
        ev.push({ type: 'curse', card: part.card });
      }
    }
    if (combat.over) break;
    if (enemy.dead) continue;
    for (const key of WEARING) if (enemy.statuses[key] > 0) enemy.statuses[key] -= 1;
    chooseMove(enemy);
  }
  if (!combat.over) startPlayerTurn(combat, run, false, ev);
  return ev;
}

function drawCards(combat, count, ev) {
  for (let drawn = 0; drawn < count; drawn += 1) {
    if (combat.draw.length === 0) {
      if (combat.discard.length === 0) break;
      combat.draw.push(...combat.rng.shuffle(combat.discard.splice(0)));
      ev.push({ type: 'shuffle', count: combat.draw.length });
    }
    const card = combat.draw.pop();
    if (combat.hand.length >= START.handMax) combat.discard.push(card);
    else combat.hand.push(card);
    ev.push({ type: 'draw', id: card.id, up: card.up });
  }
}

function gainBlock(combat, ev, amount) {
  const player = combat.player;
  const gained = player.statuses.frail > 0 ? Math.floor(amount * 0.75) : amount;
  player.block += gained;
  ev.push({ type: 'block', amount: gained });
}

function heal(run, ev, amount) {
  const healed = Math.min(amount, run.maxHp - run.hp);
  run.hp += healed;
  ev.push({ type: 'heal', amount: healed });
}

function addStatus(ev, unit, key, amount, index) {
  unit.statuses[key] += amount;
  ev.push({ type: 'status', side: index < 0 ? 'player' : 'enemy', index, key, amount });
}

/** HP lost outright, past any Block: Poison and Thorns. `enemy` is null when it is the Tidebinder who loses it. */
function suffer(combat, run, ev, enemy, amount) {
  if (enemy) {
    enemy.hp = Math.max(0, enemy.hp - amount);
    ev.push({ type: 'damage', side: 'enemy', index: enemy.index, amount, blocked: 0, lost: amount });
    if (enemy.hp === 0) killEnemy(combat, run, ev, enemy);
  } else {
    run.hp = Math.max(0, run.hp - amount);
    ev.push({ type: 'damage', side: 'player', amount, blocked: 0, lost: amount });
  }
}

function killEnemy(combat, run, ev, enemy) {
  enemy.dead = true;
  ev.push({ type: 'kill', index: enemy.index });
  for (const id of run.relics) if (RELICS[id].hook === 'onKill') heal(run, ev, RELICS[id].n);
  checkWin(combat, ev);
}

function checkWin(combat, ev) {
  if (!combat.over && combat.enemies.every((enemy) => enemy.dead)) {
    combat.over = 'win';
    ev.push({ type: 'win' });
  }
}

function lose(run, combat, ev) {
  run.hp = 0;
  combat.over = 'lose';
  ev.push({ type: 'lose' });
}

/** An attack's damage once Strength, Weak and Vulnerable are counted in. */
function attackPower(attacker, target, base) {
  let damage = base + attacker.statuses.strength;
  if (attacker.statuses.weak > 0) damage = Math.floor(damage * 0.75);
  if (target.statuses.vulnerable > 0) damage = Math.floor(damage * 1.5);
  return Math.max(0, damage);
}

function strike(combat, run, ev, attacker, target, amount) {
  const blocked = Math.min(target.block, amount);
  target.block -= blocked;
  const lost = amount - blocked;
  if (target === combat.player) {
    run.hp = Math.max(0, run.hp - lost);
    ev.push({ type: 'damage', side: 'player', from: attacker.index, amount, blocked, lost });
    if (combat.player.statuses.thorns > 0 && !attacker.dead) suffer(combat, run, ev, attacker, combat.player.statuses.thorns);
    if (run.hp <= 0) lose(run, combat, ev);
  } else {
    target.hp = Math.max(0, target.hp - lost);
    ev.push({ type: 'damage', side: 'enemy', index: target.index, amount, blocked, lost });
    if (target.hp === 0) killEnemy(combat, run, ev, target);
  }
}

/** What a card's `act` is given: the few kinds of effect every card is written from. */
function makeHelper(combat, run, ev) {
  const player = combat.player;
  const strikeEnemy = (enemy, base) => {
    if (!enemy.dead) strike(combat, run, ev, player, enemy, attackPower(player, enemy, base));
  };
  return {
    deal: (target, base) => strikeEnemy(target, base),
    dealAll: (base) => { for (const enemy of combat.enemies) strikeEnemy(enemy, base); },
    block: (amount) => gainBlock(combat, ev, amount),
    currentBlock: () => player.block,
    draw: (count) => drawCards(combat, count, ev),
    energy: (amount) => { combat.energy += amount; ev.push({ type: 'energy', amount }); },
    heal: (amount) => heal(run, ev, amount),
    apply: (target, key, amount) => {
      if (target === 'player') addStatus(ev, player, key, amount, -1);
      else if (!target.dead) addStatus(ev, target, key, amount, target.index);
    },
    applyAll: (key, amount) => { for (const enemy of combat.enemies) if (!enemy.dead) addStatus(ev, enemy, key, amount, enemy.index); },
    power: (key, amount) => { player.powers[key] = (player.powers[key] ?? 0) + amount; ev.push({ type: 'power', key, amount }); },
    removeDebuffs: () => { for (const key of DEBUFFS) player.statuses[key] = 0; ev.push({ type: 'cleanse' }); },
    has: (target, key) => (target === 'player' ? player : target).statuses[key] > 0,
    played: () => combat.played,
  };
}
