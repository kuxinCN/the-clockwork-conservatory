// A small seeded random number generator (xorshift32): the same seed gives the same fireflies,
// sparkles and drifting petals, which is what makes the screenshot scenes repeatable. The
// generator never touches Math.random, so a seeded run is fully deterministic.

export function createRandom(seed) {
  let a = (seed | 0) || 1;
  return function random() {
    a ^= a << 13;
    a ^= a >>> 17;
    a ^= a << 5;
    a |= 0;
    return (a >>> 0) / 4294967296;
  };
}
