// The act's map of rooms: branching paths of eight rooms that all end at the boss, each room typed
// by what waits in it, and which rooms can be walked to from the one the Tidebinder stands in.

import { MAP, ROOM_WEIGHTS } from './config.js';

export const ROOMS = {
  battle: { label: 'Battle', icon: 'swords', color: '#ff7a59' },
  elite: { label: 'Elite', icon: 'skull', color: '#ff4d6d' },
  event: { label: 'Event', icon: 'question', color: '#ffd36b' },
  rest: { label: 'Rest', icon: 'campfire', color: '#7dffa9' },
  shop: { label: 'Shop', icon: 'coin', color: '#6fc3ff' },
  treasure: { label: 'Treasure', icon: 'chest', color: '#ffc04d' },
  boss: { label: 'Boss', icon: 'crown', color: '#c07dff' },
};

function rollType(rng, col) {
  const entries = Object.entries(ROOM_WEIGHTS).filter(([type]) => type !== 'elite' || col >= MAP.eliteFromCol);
  let roll = rng() * entries.reduce((sum, [, weight]) => sum + weight, 0);
  for (const [type, weight] of entries) {
    roll -= weight;
    if (roll <= 0) return type;
  }
  return 'battle';
}

export function generateMap(rng) {
  const nodes = [];
  const at = new Map();
  const node = (col, row) => {
    const key = `${col}:${row}`;
    if (!at.has(key)) {
      at.set(key, {
        id: nodes.length, col, row, type: 'battle', next: [],
        x: 170 + (col - 1) * 135 + (rng() - 0.5) * 18,
        y: 158 + row * 70 + (rng() - 0.5) * 14,
      });
      nodes.push(at.get(key));
    }
    return at.get(key);
  };

  for (let path = 0; path < MAP.paths; path += 1) {
    let row = rng.int(0, MAP.lanes - 1);
    let prev = null;
    for (let col = 1; col <= MAP.cols; col += 1) {
      if (col === MAP.cols) row = Math.floor(MAP.lanes / 2);
      else if (col > 1) row = Math.min(MAP.lanes - 1, Math.max(0, row + rng.pick([-1, -1, 0, 1, 1])));
      const room = node(col, row);
      if (prev && !prev.next.includes(room.id)) prev.next.push(room.id);
      prev = room;
    }
  }

  for (const room of nodes) {
    if (room.col === 1) room.type = 'battle';
    else if (room.col === MAP.restCol) room.type = 'rest';
    else if (room.col === MAP.bossCol) room.type = 'boss';
    else room.type = rollType(rng, room.col);
  }
  // Every map offers a shop and a second rest or treasure along the way, so a run can always refit.
  for (const wanted of ['shop', 'rest']) {
    if (nodes.some((room) => room.type === wanted && room.col > 1 && room.col < MAP.restCol)) continue;
    const candidates = nodes.filter((room) => room.type === 'battle' && room.col >= 3 && room.col <= 5);
    if (candidates.length) rng.pick(candidates).type = wanted;
  }
  for (const room of nodes) room.next.sort((a, b) => a - b);
  return { nodes };
}

/** Which stretch of the act a room lies in: the first rooms, the middle, the last before the rest. */
export function tierFor(node) {
  if (node.type === 'elite') return 'elite';
  if (node.type === 'boss') return 'boss';
  return node.col <= 2 ? 0 : node.col <= 5 ? 1 : 2;
}

export function nodeAt(map, id) {
  return map.nodes[id];
}

/** The rooms that can be walked to from room `current`, or every first room when none was entered yet. */
export function reachable(map, current) {
  if (current < 0) return map.nodes.filter((room) => room.col === 1);
  return nodeAt(map, current).next.map((id) => nodeAt(map, id));
}
