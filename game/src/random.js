// A seeded random source (xorshift128+): the same seed gives the same run, which is what makes a
// battle, a map or a screenshot scene repeatable. The helpers below `random()` all draw from it.

export function createRandom(seed) {
  let ahead = (seed >>> 0) || 0x9e3779b9;
  let behind = (Math.imul(ahead ^ 0x85ebca6b, 0x27d4eb2f) ^ 0xa511e9b3) >>> 0;
  for (let warm = 0; warm < 16; warm += 1) [ahead, behind] = step(ahead, behind);

  function step(first, second) {
    const mixed = (second ^ (second << 23)) >>> 0;
    const next = (mixed ^ (mixed >>> 17) ^ first ^ (first >>> 26)) >>> 0;
    return [second, next];
  }

  const random = () => {
    [ahead, behind] = step(ahead, behind);
    return ((ahead + behind) >>> 0) / 4294967296;
  };
  random.int = (low, high) => low + Math.floor(random() * (high - low + 1));
  random.pick = (list) => list[Math.floor(random() * list.length)];
  random.chance = (share) => random() < share;
  /** A shuffled copy: the list it is given is left as it was. */
  random.shuffle = (list) => {
    const mixed = list.slice();
    for (let index = mixed.length - 1; index > 0; index -= 1) {
      const other = Math.floor(random() * (index + 1));
      [mixed[index], mixed[other]] = [mixed[other], mixed[index]];
    }
    return mixed;
  };
  return random;
}
