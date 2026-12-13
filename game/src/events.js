// The event rooms: what the Tidebinder comes across between battles, and what each choice costs or
// gives. An option's `effect` is read by eventChoose in run.js, which carries it out.

export const EVENTS = [
  {
    id: 'shrine', title: 'Wrecked Shrine', scene: 'shrine',
    text: 'A shrine of drifted coral hums in the dark. Salt-light pools in its stone bowl, and something bright lies under it.',
    options: [
      { label: 'Pray', hint: 'Heal 22 HP', effect: { heal: 22 } },
      { label: 'Tip the bowl', hint: 'Gain 60-85 Gold and lose 8 HP', effect: { hurt: 8, gold: [60, 85] } },
      { label: 'Leave quietly', hint: 'Nothing happens', effect: {} },
    ],
  },
  {
    id: 'merchant', title: 'Merchant of Mist', scene: 'merchant',
    text: 'A figure in a fog-bound boat holds up a sealed jar. "Forty gold," it gurgles, "for something the tide forgot."',
    options: [
      { label: 'Trade 40 Gold', hint: 'Gain a Rare card', effect: { goldCost: 40, addCard: 'rare' } },
      { label: 'Offer 6 Max HP', hint: 'Gain a relic', effect: { maxHp: -6, addRelic: true } },
      { label: 'Wave it away', hint: 'Nothing happens', effect: {} },
    ],
  },
  {
    id: 'conch', title: 'Whispering Conch', scene: 'conch',
    text: 'A conch larger than your head repeats the words of every binder who came before. Some of them are instructions.',
    options: [
      { label: 'Listen', hint: 'Upgrade a random card', effect: { upgrade: 1 } },
      { label: 'Shake out the pearls', hint: 'Gain 45-70 Gold and a Silt card', effect: { gold: [45, 70], silt: 1 } },
      { label: 'Leave it be', hint: 'Nothing happens', effect: {} },
    ],
  },
  {
    id: 'library', title: 'Sunken Library', scene: 'library',
    text: 'Shelves of wax tablets lean in the current. One aisle is marked with your own name.',
    options: [
      { label: 'Study the tide-charts', hint: 'Remove a card from your deck', effect: { remove: 1 } },
      { label: 'Tear out two pages', hint: 'Gain 2 random cards', effect: { addCard: 2 } },
      { label: 'Close the door', hint: 'Nothing happens', effect: {} },
    ],
  },
  {
    id: 'whale', title: 'Stranded Whale', scene: 'whale',
    text: 'A whale calf is wedged between two reefs, calling in a voice that shakes the sand.',
    options: [
      { label: 'Push it free', hint: 'Lose 10 HP and gain a relic', effect: { hurt: 10, addRelic: true } },
      { label: 'Render its blubber', hint: 'Heal to full and gain 2 Silt cards', effect: { fullHeal: true, silt: 2 } },
      { label: 'Keep walking', hint: 'Nothing happens', effect: {} },
    ],
  },
];
