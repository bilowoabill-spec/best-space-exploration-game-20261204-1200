// A small seeded random number generator (mulberry32) with the helpers world-building
// needs. The same seed always charts the same Reach, which is what makes the screenshot
// scenes repeatable and a shared seed a shared map.

export function createRandom(seed) {
  let a = seed | 0;
  function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  random.range = (low, high) => low + random() * (high - low);
  random.int = (low, high) => low + Math.floor(random() * (high - low + 1));
  random.pick = (list) => list[Math.floor(random() * list.length)];
  random.chance = (p) => random() < p;
  return random;
}

/** A stable 0..1 hash of an integer, for per-site art details that must not drift. */
export function hash01(n) {
  let t = (n | 0) + 0x6d2b79f5;
  t = Math.imul(t ^ (t >>> 15), 1 | t);
  t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
