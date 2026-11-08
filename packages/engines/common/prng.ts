/**
 * Deterministic 32-bit Mulberry32 PRNG.
 * Pure function: takes a 32-bit integer seed and returns a random number generator function
 * yielding floats in [0, 1).
 * NO Math.random or Date.now used anywhere.
 */
export function createMulberry32(seed: number): () => number {
  let s = seed >>> 0;
  return function next(): number {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Hash a string seed into a 32-bit unsigned integer using FNV-1a.
 */
export function hashStringToSeed(seedStr: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * Deterministic Fisher-Yates array shuffle using the provided PRNG generator.
 * Does not mutate the input array.
 */
export function shuffleArray<T>(items: readonly T[], prng: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(prng() * (i + 1));
    const temp = result[i];
    result[i] = result[j];
    result[j] = temp;
  }
  return result;
}

