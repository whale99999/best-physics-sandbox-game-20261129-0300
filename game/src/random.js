// Tumbleyard — a tiny seeded random generator (mulberry32) so staged
// screenshot scenes and demo builds play out the same way every time.
export function createRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick a number in [min, max) from the seeded stream. */
export function range(random, min, max) {
  return min + random() * (max - min);
}

/** Pick one item from an array with the seeded stream. */
export function pick(random, items) {
  return items[Math.floor(random() * items.length)];
}
