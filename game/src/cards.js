// Every card the Tidebinder can hold: its name, type, rarity, cost, what it says and what it does.
// A card's numbers live in `values`, with `up` holding the upgraded ones; `act` is handed the
// battle's helper object and carries the effect out, so a card holds rules and never draws.

let nextUid = 1;

/** What the words on the cards mean, for the help panel. */
export const KEYWORDS = {
  Weak: 'Deals 25% less attack damage.',
  Vulnerable: 'Takes 50% more attack damage.',
  Frail: 'Gains 25% less Block.',
  Poison: 'Loses HP equal to its Poison as its turn begins; Poison then falls by 1.',
  Thorns: 'Deals its Thorns back to whoever attacks it. Falls by 1 at the end of its turn.',
  Strength: 'Adds to every attack it makes.',
  Ethereal: 'Exhausted when the turn ends.',
  Exhaust: 'Gone for the rest of the battle once played.',
};

export const CARDS = {
  // ---- the starting deck
  brineSlash: {
    name: 'Brine Slash', type: 'attack', rarity: 'starter', cost: 1, target: true, icon: 'slash',
    values: { dmg: 6 }, up: { dmg: 9 },
    text: (v) => `Deal ${v.dmg} damage.`,
    act: (c, t, v) => c.deal(t, v.dmg),
  },
  reefWard: {
    name: 'Reef Ward', type: 'skill', rarity: 'starter', cost: 1, icon: 'shield',
    values: { blk: 5 }, up: { blk: 8 },
    text: (v) => `Gain ${v.blk} Block.`,
    act: (c, t, v) => c.block(v.blk),
  },
  undertow: {
    name: 'Undertow', type: 'attack', rarity: 'starter', cost: 1, target: true, icon: 'wave',
    values: { dmg: 4, draw: 1 }, up: { dmg: 6 },
    text: (v) => `Deal ${v.dmg} damage. Draw ${v.draw} card.`,
    act: (c, t, v) => { c.deal(t, v.dmg); c.draw(v.draw); },
  },

  // ---- common
  eelJab: {
    name: 'Eel Jab', type: 'attack', rarity: 'common', cost: 0, target: true, icon: 'bolt',
    values: { dmg: 3 }, up: { dmg: 5 },
    text: (v) => `Deal ${v.dmg} damage.`,
    act: (c, t, v) => c.deal(t, v.dmg),
  },
  riptide: {
    name: 'Riptide', type: 'attack', rarity: 'common', cost: 1, target: true, icon: 'tide',
    values: { dmg: 7, weak: 1 }, up: { dmg: 10, weak: 2 },
    text: (v) => `Deal ${v.dmg} damage. Apply ${v.weak} Weak.`,
    act: (c, t, v) => { c.deal(t, v.dmg); c.apply(t, 'weak', v.weak); },
  },
  coralSpear: {
    name: 'Coral Spear', type: 'attack', rarity: 'common', cost: 2, target: true, icon: 'spear',
    values: { dmg: 13 }, up: { dmg: 17 },
    text: (v) => `Deal ${v.dmg} damage.`,
    act: (c, t, v) => c.deal(t, v.dmg),
  },
  whirlpool: {
    name: 'Whirlpool', type: 'attack', rarity: 'common', cost: 1, icon: 'whirl',
    values: { dmg: 5 }, up: { dmg: 8 },
    text: (v) => `Deal ${v.dmg} damage to ALL enemies.`,
    act: (c, t, v) => c.dealAll(v.dmg),
  },
  pistolSnap: {
    name: 'Pistol Snap', type: 'attack', rarity: 'common', cost: 2, target: true, icon: 'snap',
    values: { dmg: 4, times: 3 }, up: { dmg: 5 },
    text: (v) => `Deal ${v.dmg} damage ${v.times} times.`,
    act: (c, t, v) => { for (let hit = 0; hit < v.times; hit += 1) c.deal(t, v.dmg); },
  },
  abyssGaze: {
    name: 'Abyssal Gaze', type: 'skill', rarity: 'common', cost: 1, target: true, icon: 'eye',
    values: { vuln: 2 }, up: { vuln: 3 },
    text: (v) => `Apply ${v.vuln} Vulnerable.`,
    act: (c, t, v) => c.apply(t, 'vulnerable', v.vuln),
  },
  netCaster: {
    name: 'Netcaster', type: 'skill', rarity: 'common', cost: 1, target: true, icon: 'net',
    values: { weak: 2, draw: 1 }, up: { weak: 3 },
    text: (v) => `Apply ${v.weak} Weak. Draw ${v.draw} card.`,
    act: (c, t, v) => { c.apply(t, 'weak', v.weak); c.draw(v.draw); },
  },
  grimCurrent: {
    name: 'Grim Current', type: 'skill', rarity: 'common', cost: 1, target: true, icon: 'drop',
    values: { poison: 3 }, up: { poison: 4 },
    text: (v) => `Apply ${v.poison} Poison.`,
    act: (c, t, v) => c.apply(t, 'poison', v.poison),
  },
  tidalPool: {
    name: 'Tidal Pool', type: 'skill', rarity: 'common', cost: 1, icon: 'veil',
    values: { blk: 8 }, up: { blk: 11 },
    text: (v) => `Gain ${v.blk} Block.`,
    act: (c, t, v) => c.block(v.blk),
  },
  currentShift: {
    name: 'Shifting Current', type: 'skill', rarity: 'common', cost: 1, icon: 'wave',
    values: { blk: 5, draw: 2 }, up: { blk: 7 },
    text: (v) => `Gain ${v.blk} Block. Draw ${v.draw} cards.`,
    act: (c, t, v) => { c.block(v.blk); c.draw(v.draw); },
  },
  bracing: {
    name: 'Bracing Wake', type: 'skill', rarity: 'common', cost: 0, icon: 'tide',
    values: { blk: 3 }, up: { blk: 5 },
    text: (v) => `Gain ${v.blk} Block.`,
    act: (c, t, v) => c.block(v.blk),
  },

  // ---- uncommon
  ghostHarpoon: {
    name: 'Ghost Harpoon', type: 'attack', rarity: 'uncommon', cost: 2, target: true, icon: 'harpoon', exhaust: true,
    values: { dmg: 14 }, up: { dmg: 18 },
    text: (v) => `Deal ${v.dmg} damage. Exhaust.`,
    act: (c, t, v) => c.deal(t, v.dmg),
  },
  leechBite: {
    name: 'Lamprey Bite', type: 'attack', rarity: 'uncommon', cost: 1, target: true, icon: 'fang',
    values: { dmg: 6, heal: 3 }, up: { dmg: 8, heal: 4 },
    text: (v) => `Deal ${v.dmg} damage. Heal ${v.heal} HP.`,
    act: (c, t, v) => { c.deal(t, v.dmg); c.heal(v.heal); },
  },
  depthCharge: {
    name: 'Depth Charge', type: 'attack', rarity: 'uncommon', cost: 2, target: true, icon: 'bomb',
    values: { per: 6 }, up: { per: 8 },
    text: (v) => `Deal ${v.per} damage for each card played this turn (this one included).`,
    act: (c, t, v) => c.deal(t, v.per * c.played()),
  },
  rushingTide: {
    name: 'Rushing Tide', type: 'attack', rarity: 'uncommon', cost: 1, target: true, icon: 'wave',
    values: { dmg: 8 }, up: { dmg: 10 },
    text: (v) => `Deal ${v.dmg} damage. Double it if the target is Weak.`,
    act: (c, t, v) => c.deal(t, c.has(t, 'weak') ? v.dmg * 2 : v.dmg),
  },
  tidalReckoning: {
    name: 'Tidal Reckoning', type: 'attack', rarity: 'uncommon', cost: 1, target: true, icon: 'whirl',
    values: { bonus: 0 }, up: { bonus: 8 },
    text: (v) => `Deal damage equal to your Block${v.bonus ? ` plus ${v.bonus}` : ''}.`,
    act: (c, t, v) => c.deal(t, c.currentBlock() + v.bonus),
  },
  urchinGuard: {
    name: 'Urchin Guard', type: 'skill', rarity: 'uncommon', cost: 1, icon: 'thorns',
    values: { blk: 5, thorns: 3 }, up: { blk: 7, thorns: 4 },
    text: (v) => `Gain ${v.blk} Block. Gain ${v.thorns} Thorns.`,
    act: (c, t, v) => { c.block(v.blk); c.apply('player', 'thorns', v.thorns); },
  },
  moonwater: {
    name: 'Moonwater Flask', type: 'skill', rarity: 'uncommon', cost: 0, icon: 'pearl', exhaust: true,
    values: { heal: 5 }, up: { heal: 8 },
    text: (v) => `Heal ${v.heal} HP. Exhaust.`,
    act: (c, t, v) => c.heal(v.heal),
  },
  cleansing: {
    name: 'Cleansing Current', type: 'skill', rarity: 'uncommon', cost: 1, icon: 'tide',
    values: { blk: 0 }, up: { blk: 6 },
    text: (v) => `Remove all of your debuffs.${v.blk ? ` Gain ${v.blk} Block.` : ''}`,
    act: (c, t, v) => { c.removeDebuffs(); if (v.blk) c.block(v.blk); },
  },
  bubbleVeil: {
    name: 'Bubble Veil', type: 'skill', rarity: 'uncommon', cost: 1, icon: 'veil',
    values: { blk: 6 }, up: { blk: 9 },
    text: (v) => `Gain ${v.blk} Block. Next turn, gain ${v.blk} Block.`,
    act: (c, t, v) => { c.block(v.blk); c.power('nextBlock', v.blk); },
  },
  sirenSong: {
    name: 'Siren Song', type: 'power', rarity: 'uncommon', cost: 2, icon: 'note',
    values: { weak: 1 }, up: { weak: 2 },
    text: (v) => `At the start of each turn, apply ${v.weak} Weak to ALL enemies.`,
    act: (c, t, v) => c.power('weakAll', v.weak),
  },
  pearlInsight: {
    name: 'Pearl of Insight', type: 'power', rarity: 'uncommon', cost: 1, icon: 'pearl',
    values: { draw: 1 }, up: { cost: 0 },
    text: (v) => `Draw ${v.draw} extra card each turn.`,
    act: (c, t, v) => c.power('draw', v.draw),
  },

  // ---- rare
  typhoon: {
    name: 'Typhoon', type: 'attack', rarity: 'rare', cost: 3, icon: 'whirl',
    values: { dmg: 18, vuln: 1 }, up: { dmg: 24 },
    text: (v) => `Deal ${v.dmg} damage to ALL enemies. Apply ${v.vuln} Vulnerable.`,
    act: (c, t, v) => { c.dealAll(v.dmg); c.applyAll('vulnerable', v.vuln); },
  },
  reefFrenzy: {
    name: 'Reef Frenzy', type: 'attack', rarity: 'rare', cost: 2, target: true, icon: 'fang',
    values: { dmg: 4, times: 5 }, up: { times: 7 },
    text: (v) => `Deal ${v.dmg} damage ${v.times} times.`,
    act: (c, t, v) => { for (let hit = 0; hit < v.times; hit += 1) c.deal(t, v.dmg); },
  },
  heartOfTide: {
    name: 'Heart of the Tide', type: 'power', rarity: 'rare', cost: 3, icon: 'heart',
    values: { n: 1 }, up: { cost: 2 },
    text: (v) => `Gain ${v.n} Energy at the start of each turn.`,
    act: (c, t, v) => c.power('energy', v.n),
  },
  wrathDeep: {
    name: 'Wrath of the Deep', type: 'power', rarity: 'rare', cost: 2, icon: 'strong',
    values: { n: 2 }, up: { n: 3 },
    text: (v) => `Gain ${v.n} Strength at the start of each turn.`,
    act: (c, t, v) => c.power('strength', v.n),
  },
  barnacleCoat: {
    name: 'Barnacle Coat', type: 'power', rarity: 'rare', cost: 2, icon: 'coat',
    values: { blk: 5 }, up: { blk: 7 },
    text: (v) => `At the end of your turn, gain ${v.blk} Block.`,
    act: (c, t, v) => c.power('endBlock', v.blk),
  },

  // ---- what some creatures leave behind
  silt: {
    name: 'Silt', type: 'status', rarity: 'status', cost: 0, icon: 'silt', unplayable: true, ethereal: true,
    values: {}, up: {},
    text: () => 'Unplayable. Ethereal.',
    act: () => {},
  },
};

export function makeCard(id, up = false) {
  return { uid: nextUid++, id, up };
}

/** The ten cards every run starts with: five cuts, four wards and one undertow. */
export function starterDeck() {
  const deck = [];
  for (let copy = 0; copy < 5; copy += 1) deck.push(makeCard('brineSlash'));
  for (let copy = 0; copy < 4; copy += 1) deck.push(makeCard('reefWard'));
  deck.push(makeCard('undertow'));
  return deck;
}

export function cardValues(def, up) {
  return up ? { ...def.values, ...def.up } : def.values;
}

/** The Energy a card costs, or null when it cannot be played at all. */
export function cardCost(inst) {
  const def = CARDS[inst.id];
  if (def.unplayable) return null;
  return inst.up && def.up && def.up.cost !== undefined ? def.up.cost : def.cost;
}

export function cardName(inst) {
  return CARDS[inst.id].name + (inst.up ? '+' : '');
}

export function cardText(inst) {
  const def = CARDS[inst.id];
  return def.text(cardValues(def, inst.up));
}

/** Which cards a reward can offer, by rarity. */
export const REWARD_POOL = { common: [], uncommon: [], rare: [] };
for (const [id, def] of Object.entries(CARDS)) if (REWARD_POOL[def.rarity]) REWARD_POOL[def.rarity].push(id);
