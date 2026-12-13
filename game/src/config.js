// Every tuning number, layout constant and colour in one place. The playfield is a fixed 1280x720
// logical area the renderer scales to the window, so nothing here depends on the screen size.

export const VIEW = { width: 1280, height: 720 };

/** The Tidebinder's starting numbers. */
export const START = { hp: 72, gold: 80, energy: 3, draw: 5, handMax: 10 };

/** How likely each card rarity is in a battle reward, and how much an elite win favours the rare ones. */
export const REWARD = { choices: 3, rarity: { common: 0.6, uncommon: 0.31, rare: 0.09 }, eliteRareBonus: 0.25 };

/** Shop prices in Gold, by rarity, and the price of removing one card. */
export const SHOP = {
  card: { common: [44, 58], uncommon: [66, 86], rare: [110, 140] },
  relic: { common: [135, 165], rare: [180, 220] },
  remove: 70,
  cards: 5,
  relics: 2,
};

/** Healing at a rest room, as a share of the most HP the Tidebinder can have. */
export const REST = { healFrac: 0.3 };

/** The act: eight rooms of branching currents, a rest before the boss room. */
export const MAP = { cols: 8, lanes: 7, paths: 5, bossCol: 8, restCol: 7, eliteFromCol: 3 };
export const ROOM_WEIGHTS = { battle: 0.46, event: 0.22, elite: 0.12, rest: 0.08, shop: 0.07, treasure: 0.05 };

/** Where the Tidebinder and one, two or three enemies stand in a battle (x: centre, y: feet). */
export const PLAYER_POS = { x: 250, y: 352 };
export const ENEMY_SLOTS = {
  1: [{ x: 980, y: 348 }],
  2: [{ x: 860, y: 346 }, { x: 1110, y: 342 }],
  3: [{ x: 780, y: 350 }, { x: 985, y: 344 }, { x: 1185, y: 350 }],
};

/** Hand layout, in playfield pixels. */
export const HAND = { cardW: 176, cardH: 248, bottom: 12, gap: 152, max: 10, centerX: 640, left: 188, right: 1096 };

export const SAVE_KEY = 'tidebinder.run.v1';

export const PALETTE = {
  seaTop: '#0d4468', seaMid: '#072a45', seaBottom: '#030d1a',
  panel: 'rgba(6, 24, 38, 0.94)',
  ink: '#eef8ff', dim: '#9fbcd4', gold: '#ffd36b',
  attack: '#ff6a4d', skill: '#3ad0e6', power: '#c07dff', status: '#8792a0',
  hp: '#ff4f66', block: '#8fdcff', poison: '#9be34a', buff: '#ffc247', debuff: '#d968ff', heal: '#6cf0a8',
  player: '#6fe3ff',
};

export const FONT = {
  ui: '"Lato", "Segoe UI", "Helvetica Neue", system-ui, sans-serif',
  title: '"DejaVu Serif", "Liberation Serif", Georgia, serif',
};
