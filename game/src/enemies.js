// The creatures of the Shoals: how tough each is, how big it looks and how it fights. A move is a
// list of parts; the first part is what the intent above the creature shows, the rest happen with
// it. `sequence` is the order it uses its moves in, looping.

export const ENEMIES = {
  reefRazer: {
    name: 'Reef Razer', art: 'razer', size: 150, hp: [24, 28],
    moves: [
      { label: 'Bite', parts: [{ kind: 'attack', n: 7 }] },
      { label: 'Sharpen', parts: [{ kind: 'buff', status: 'strength', n: 2 }] },
      { label: 'Guard', parts: [{ kind: 'block', n: 6 }] },
    ],
    sequence: [0, 0, 1, 0, 2, 0],
  },
  mireWisp: {
    name: 'Mire Wisp', art: 'wisp', size: 120, hp: [17, 20],
    moves: [
      { label: 'Zap', parts: [{ kind: 'attack', n: 5 }, { kind: 'debuff', status: 'weak', n: 1 }] },
      { label: 'Fade', parts: [{ kind: 'block', n: 7 }] },
      { label: 'Dim', parts: [{ kind: 'debuff', status: 'frail', n: 2 }, { kind: 'block', n: 4 }] },
    ],
    sequence: [0, 1, 0, 2, 0, 1],
  },
  barnacleBrute: {
    name: 'Barnacle Brute', art: 'brute', size: 180, hp: [36, 42],
    moves: [
      { label: 'Slam', parts: [{ kind: 'attack', n: 11 }] },
      { label: 'Harden', parts: [{ kind: 'block', n: 10 }] },
      { label: 'Bellow', parts: [{ kind: 'debuff', status: 'vulnerable', n: 2 }] },
    ],
    sequence: [2, 0, 1, 0, 0, 1],
  },
  saltHarpy: {
    name: 'Salt Harpy', art: 'harpy', size: 135, hp: [20, 24],
    moves: [
      { label: 'Dart', parts: [{ kind: 'multi', n: 4, times: 2 }] },
      { label: 'Screech', parts: [{ kind: 'debuff', status: 'weak', n: 2 }] },
      { label: 'Preen', parts: [{ kind: 'heal', n: 5 }] },
    ],
    sequence: [0, 1, 2, 0, 1, 0],
  },
  drownedSailor: {
    name: 'Drowned Sailor', art: 'sailor', size: 150, hp: [22, 26],
    moves: [
      { label: 'Rusty Cut', parts: [{ kind: 'attack', n: 8 }] },
      { label: 'Barnacle Spit', parts: [{ kind: 'curse', card: 'silt', n: 1 }, { kind: 'debuff', status: 'frail', n: 1 }] },
    ],
    sequence: [0, 1, 0, 0, 1, 0],
  },
  eelMatron: {
    name: 'Eel Matron', art: 'eel', size: 170, hp: [28, 32],
    moves: [
      { label: 'Volt Lash', parts: [{ kind: 'attack', n: 9 }, { kind: 'debuff', status: 'vulnerable', n: 1 }] },
      { label: 'Coil', parts: [{ kind: 'buff', status: 'strength', n: 3 }] },
    ],
    sequence: [1, 0, 0, 1, 0],
  },
  lockjawSnapper: {
    name: 'Lockjaw Snapper', art: 'snapper', size: 160, hp: [30, 34],
    moves: [
      { label: 'Snap', parts: [{ kind: 'multi', n: 6, times: 2 }] },
      { label: 'Shell Up', parts: [{ kind: 'block', n: 12 }] },
    ],
    sequence: [1, 0, 1, 0, 0],
  },

  // ---- elites: one to a room, worth a relic
  coralGolem: {
    name: 'Coral Golem', art: 'golem', size: 210, hp: [72, 78],
    moves: [
      { label: 'Coral Crush', parts: [{ kind: 'attack', n: 15 }] },
      { label: 'Spined Hull', parts: [{ kind: 'block', n: 8 }, { kind: 'buff', status: 'thorns', n: 4 }] },
      { label: 'Tremor', parts: [{ kind: 'multi', n: 6, times: 3 }] },
    ],
    sequence: [0, 1, 2, 0, 1, 2, 2],
  },
  mawEel: {
    name: 'Maw Eel', art: 'mawEel', size: 230, hp: [60, 66],
    moves: [
      { label: 'Swallow', parts: [{ kind: 'attack', n: 13 }] },
      { label: 'Dread Maw', parts: [{ kind: 'debuff', status: 'vulnerable', n: 2 }, { kind: 'debuff', status: 'weak', n: 1 }] },
      { label: 'Lunge', parts: [{ kind: 'multi', n: 5, times: 3 }] },
    ],
    sequence: [0, 2, 1, 0, 2, 2, 1],
  },

  // ---- the boss, at the end of every road
  drownedLeviathan: {
    name: 'Drowned Leviathan', art: 'leviathan', size: 330, hp: [170, 176],
    moves: [
      { label: 'Rise', parts: [{ kind: 'buff', status: 'strength', n: 3 }] },
      { label: 'Tsunami', parts: [{ kind: 'multi', n: 9, times: 2 }] },
      { label: 'Coil', parts: [{ kind: 'block', n: 18 }] },
      { label: 'Abyssal Maw', parts: [{ kind: 'attack', n: 20 }, { kind: 'curse', card: 'silt', n: 1 }] },
      { label: 'Abyssal Roar', parts: [{ kind: 'debuff', status: 'vulnerable', n: 2 }, { kind: 'debuff', status: 'weak', n: 2 }] },
    ],
    sequence: [0, 1, 3, 2, 4, 1, 3, 2, 1],
  },
};

/** Which creatures an ordinary battle in each stretch of the act draws from. */
export const ENCOUNTERS = {
  0: [['reefRazer'], ['mireWisp', 'mireWisp'], ['saltHarpy', 'reefRazer'], ['drownedSailor'], ['mireWisp', 'drownedSailor']],
  1: [['barnacleBrute', 'mireWisp'], ['eelMatron', 'saltHarpy'], ['lockjawSnapper', 'reefRazer'], ['drownedSailor', 'drownedSailor', 'mireWisp'], ['eelMatron', 'reefRazer', 'saltHarpy']],
  2: [['barnacleBrute', 'eelMatron'], ['lockjawSnapper', 'mireWisp', 'mireWisp'], ['barnacleBrute', 'saltHarpy', 'drownedSailor'], ['eelMatron', 'lockjawSnapper']],
  elite: [['coralGolem'], ['mawEel']],
  boss: [['drownedLeviathan']],
};
