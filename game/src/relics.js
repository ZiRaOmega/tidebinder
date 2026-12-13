// Relics: treasures whose effect lasts the whole run. `hook` names the moment each one acts and `n`
// how much, so the rules that fire them stay in one place (combat.js and run.js).

export const RELICS = {
  driftwoodCharm: { name: 'Driftwood Charm', icon: 'branch', rarity: 'common', hook: 'firstEnergy', n: 1, text: 'Gain 1 Energy on your first turn of each battle.' },
  leechStone: { name: 'Leech Stone', icon: 'stone', rarity: 'common', hook: 'onKill', n: 3, text: 'Heal 3 HP whenever an enemy dies.' },
  gildedScale: { name: 'Gilded Scale', icon: 'scale', rarity: 'common', hook: 'gold', n: 0.25, text: 'Earn 25% more Gold.' },
  sharkTooth: { name: 'Shark-Tooth Band', icon: 'tooth', rarity: 'common', hook: 'startStrength', n: 1, text: 'Start each battle with 1 Strength.' },
  sirenMirror: { name: "Siren's Mirror", icon: 'mirror', rarity: 'common', hook: 'draw', n: 1, text: 'Draw 1 extra card each turn.' },
  saltPearl: { name: 'Salt Pearl', icon: 'pearl', rarity: 'common', hook: 'postHeal', n: 4, text: 'Heal 4 HP after each battle.' },
  silverVoice: { name: 'Silver Voice', icon: 'voice', rarity: 'common', hook: 'discount', n: 0.2, text: 'Cards and relics cost 20% less in shops.' },
  moonConch: { name: 'Moon Conch', icon: 'conch', rarity: 'uncommon', hook: 'startVuln', n: 1, text: 'Start each battle with 1 Vulnerable on every enemy.' },
  urchinCrown: { name: 'Urchin Crown', icon: 'urchin', rarity: 'uncommon', hook: 'startThorns', n: 3, text: 'Start each battle with 3 Thorns.' },
  barnacleAegis: { name: 'Barnacle Aegis', icon: 'shield', rarity: 'uncommon', hook: 'endBlock', n: 4, text: 'Gain 4 Block at the end of your turn.' },
  tideBell: { name: 'Tide Bell', icon: 'bell', rarity: 'uncommon', hook: 'onPower', n: 6, text: 'Whenever you play a Power, gain 6 Block.' },
  heartCoral: { name: 'Heart Coral', icon: 'coral', rarity: 'rare', hook: 'energy', n: 1, text: 'Gain 1 Energy at the start of each turn.' },
};

/** The relics a shop can stock, by rarity. */
export const RELIC_POOLS = { common: [], uncommon: [], rare: [] };
for (const [id, relic] of Object.entries(RELICS)) RELIC_POOLS[relic.rarity].push(id);
