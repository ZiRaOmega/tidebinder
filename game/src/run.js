// A run from the first room to the last: what the Tidebinder carries (HP, Gold, deck, relics), which
// rooms can be entered, what each room holds, and the rewards, upgrades and shops between battles.
// No drawing and no browser in it. Every random draw is salted by the run's seed and the rooms
// already walked, so a saved run reopened carries on as it would have.

import { REWARD, REST, SHOP, START } from './config.js';
import { CARDS, REWARD_POOL, makeCard, starterDeck } from './cards.js';
import { ENCOUNTERS } from './enemies.js';
import { EVENTS } from './events.js';
import { generateMap, reachable as nextRooms, tierFor, nodeAt } from './map.js';
import { RELICS } from './relics.js';
import { createRandom } from './random.js';
import { startCombat } from './combat.js';

export function createRun(seed) {
  return {
    seed,
    hp: START.hp, maxHp: START.hp, gold: START.gold,
    deck: starterDeck(), relics: ['driftwoodCharm'],
    map: generateMap(createRandom(seed ^ 0x51ed270b)),
    current: -1, path: [],
    screen: 'map', room: null, overlay: null, leaving: false, over: null,
    stats: { rooms: 0, battles: 0, turns: 0, elites: 0, cardsPlayed: 0, goldEarned: 0 },
  };
}

/** A random source private to this run and this room, so nothing else that draws can change it. */
function salted(run, salt) {
  return createRandom((run.seed ^ Math.imul(run.stats.rooms + 1, 0x9e3779b1) ^ salt) >>> 0);
}

function healRun(run, amount) {
  run.hp = Math.min(run.maxHp, run.hp + amount);
}

/** The rooms that can be walked to from where the Tidebinder stands. */
export function reachable(run) {
  return nextRooms(run.map, run.current);
}

/** Walks into a room and lays out what it holds. The room is `run.room`; the screen to show is `run.screen`. */
export function enterNode(run, nodeId) {
  const node = nodeAt(run.map, nodeId);
  run.current = nodeId;
  run.path.push(nodeId);
  run.stats.rooms += 1;
  run.room = null;
  run.overlay = null;
  run.leaving = false;
  const kind = node.type;
  if (kind === 'battle' || kind === 'elite' || kind === 'boss') {
    const rng = salted(run, 0x11);
    run.stats.battles += 1;
    if (kind === 'elite') run.stats.elites += 1;
    run.room = { type: 'combat', kind, combat: startCombat(run, rng.pick(ENCOUNTERS[tierFor(node)]), rng.int(1, 2 ** 31 - 1)) };
    run.screen = 'combat';
    return run.room;
  }
  if (kind === 'event') {
    run.room = { type: 'event', event: salted(run, 0x22).pick(EVENTS) };
    run.screen = 'event';
  } else if (kind === 'rest') {
    run.room = { type: 'rest' };
    run.screen = 'rest';
  } else if (kind === 'shop') {
    run.room = makeShop(run);
    run.screen = 'shop';
  } else {
    run.room = { type: 'treasure', relics: rollRelics(run, 2, 'any', salted(run, 0x44)) };
    run.screen = 'treasure';
  }
  return run.room;
}

/** After a battle ends: its Gold and the card choices won, or the end of the run. */
export function settleCombat(run) {
  const combat = run.room.combat;
  const kind = run.room.kind;
  run.stats.turns += combat.turn;
  if (combat.over === 'lose') return endRun(run, 'defeat');

  const rng = salted(run, 0x55);
  const bonus = run.relics.some((id) => RELICS[id].hook === 'gold') ? 1.25 : 1;
  const gold = Math.round(rng.int(kind === 'elite' ? 28 : 16, kind === 'elite' ? 40 : 26) * bonus);
  run.gold += gold;
  run.stats.goldEarned += gold;
  for (const id of run.relics) if (RELICS[id].hook === 'postHeal') healRun(run, RELICS[id].n);
  const relic = kind === 'elite' ? rollRelics(run, 1, 'any', rng)[0] : null;
  if (relic) run.relics.push(relic);
  run.room = { type: 'reward', kind, gold, relic, cards: rollCardChoices(rng, kind === 'elite' ? REWARD.eliteRareBonus : 0) };
  run.screen = 'reward';
}

/** Takes the reward card at `index`, or none when it is null, and goes back to the map or ends the run. */
export function takeReward(run, index) {
  const card = index === null ? undefined : run.room.cards[index];
  if (card) run.deck.push(card);
  if (run.room.kind === 'boss') return endRun(run, 'victory');
  leaveRoom(run);
}

export const REST_OPTIONS = [
  { id: 'heal', label: 'Rest', hint: `Heal ${Math.round(REST.healFrac * 100)}% of your Max HP` },
  { id: 'upgrade', label: 'Bind a card', hint: 'Upgrade one card in your deck' },
  { id: 'leave', label: 'Move on', hint: 'Nothing happens' },
];

export function restAction(run, choice) {
  if (choice === 'heal') {
    healRun(run, Math.round(run.maxHp * REST.healFrac));
    leaveRoom(run);
  } else if (choice === 'upgrade') {
    if (run.deck.some((card) => !card.up && !CARDS[card.id].unplayable)) run.overlay = 'upgrade';
  } else if (choice === 'leave') leaveRoom(run);
}

export function shopBuy(run, kind, index) {
  const shop = run.room;
  if (kind === 'remove') {
    if (shop.removal.used || run.gold < shop.removal.price) return false;
    run.gold -= shop.removal.price;
    shop.removal.used = true;
    run.overlay = 'remove';
    return true;
  }
  const item = kind === 'card' ? shop.cards[index] : shop.relics[index];
  if (!item || item.sold || run.gold < item.price) return false;
  run.gold -= item.price;
  item.sold = true;
  if (kind === 'card') run.deck.push(item.card);
  else run.relics.push(item.id);
  return true;
}

/** Carries out an event room's option. Returns false when the Tidebinder cannot pay for it. */
export function eventChoose(run, index) {
  const option = run.room.event.options[index];
  if (!option) return false;
  const effect = option.effect ?? {};
  if ((effect.goldCost ?? 0) > run.gold) return false;
  const rng = salted(run, 0x66);
  run.gold -= effect.goldCost ?? 0;
  if (effect.hurt) run.hp = Math.max(1, run.hp - effect.hurt);
  if (effect.heal) healRun(run, effect.heal);
  if (effect.fullHeal) run.hp = run.maxHp;
  if (effect.gold) {
    const gold = rng.int(effect.gold[0], effect.gold[1]);
    run.gold += gold;
    run.stats.goldEarned += gold;
  }
  if (effect.maxHp) {
    run.maxHp = Math.max(10, run.maxHp + effect.maxHp);
    run.hp = Math.min(run.hp, run.maxHp);
  }
  if (typeof effect.addCard === 'string') run.deck.push(makeCard(rng.pick(REWARD_POOL[effect.addCard])));
  else if (typeof effect.addCard === 'number') {
    for (let copy = 0; copy < effect.addCard; copy += 1) run.deck.push(makeCard(rng.pick(REWARD_POOL[drawRarity(rng, 0)])));
  }
  if (effect.addRelic) {
    const relic = rollRelics(run, 1, 'any', rng)[0];
    if (relic) run.relics.push(relic);
  }
  if (effect.upgrade) {
    const upgradable = run.deck.filter((card) => !card.up && !CARDS[card.id].unplayable);
    if (upgradable.length) rng.pick(upgradable).up = true;
  }
  if (effect.silt) for (let copy = 0; copy < effect.silt; copy += 1) run.deck.push(makeCard('silt'));
  if (effect.remove) {
    run.leaving = true;
    run.overlay = 'remove';
    return true;
  }
  leaveRoom(run);
  return true;
}

export function treasureTake(run, index) {
  const relic = run.room.relics[index];
  if (relic) run.relics.push(relic);
  leaveRoom(run);
}

/** Chooses a card while a picker is open: the one to upgrade, or the one to remove. */
export function pickCard(run, uid) {
  if (run.overlay !== 'upgrade' && run.overlay !== 'remove') return false;
  const card = run.deck.find((entry) => entry.uid === uid);
  if (!card) return false;
  if (run.overlay === 'upgrade') {
    if (card.up || CARDS[card.id].unplayable) return false;
    card.up = true;
  } else run.deck.splice(run.deck.indexOf(card), 1);
  run.overlay = null;
  if (run.leaving) {
    run.leaving = false;
    leaveRoom(run);
  } else if (run.room?.type === 'rest') leaveRoom(run);
  return true;
}

export function openOverlay(run, name) {
  run.overlay = name;
}

/** Closes an open panel. A card removal already paid for cannot be put off: its picker stays. */
export function closeOverlay(run) {
  if (run.overlay === 'remove' && (run.leaving || run.room?.type === 'shop')) return false;
  run.overlay = null;
  return true;
}

export function leaveRoom(run) {
  run.room = null;
  run.overlay = null;
  run.leaving = false;
  run.screen = 'map';
}

export function endRun(run, result) {
  run.over = result;
  run.room = null;
  run.overlay = null;
  run.screen = 'over';
}

function drawRarity(rng, bonus) {
  const roll = rng();
  const rare = Math.min(0.4, REWARD.rarity.rare + bonus);
  if (roll < rare) return 'rare';
  if (roll < rare + REWARD.rarity.uncommon) return 'uncommon';
  return 'common';
}

function rollCardChoices(rng, bonus) {
  const cards = [];
  for (let slot = 0; slot < REWARD.choices; slot += 1) cards.push(makeCard(rng.pick(REWARD_POOL[drawRarity(rng, bonus)])));
  return cards;
}

/** Relics the Tidebinder does not hold yet: from every rarity, or none of the rare ones. */
function rollRelics(run, count, kind, rng) {
  const owned = new Set(run.relics);
  const pool = Object.keys(RELICS).filter((id) => !owned.has(id) && (kind !== 'common' || RELICS[id].rarity !== 'rare'));
  return rng.shuffle(pool).slice(0, count);
}

function price(run, range, rng) {
  const cut = run.relics.some((id) => RELICS[id].hook === 'discount') ? 0.8 : 1;
  return Math.max(5, Math.round((rng.int(range[0], range[1]) * cut) / 5) * 5);
}

function makeShop(run) {
  const rng = salted(run, 0x33);
  const cards = [];
  for (let slot = 0; slot < SHOP.cards; slot += 1) {
    const rarity = drawRarity(rng, 0);
    cards.push({ card: makeCard(rng.pick(REWARD_POOL[rarity])), rarity, price: price(run, SHOP.card[rarity], rng), sold: false });
  }
  const relics = rollRelics(run, SHOP.relics, rng.chance(0.25) ? 'any' : 'common', rng).map((id) => ({
    id, price: price(run, SHOP.relic[RELICS[id].rarity === 'rare' ? 'rare' : 'common'], rng), sold: false,
  }));
  return { type: 'shop', cards, relics, removal: { price: price(run, [SHOP.remove, SHOP.remove], rng), used: false } };
}
