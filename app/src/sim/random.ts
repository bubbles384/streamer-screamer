export function normalizeSeed(seed: number): number {
  const value = seed >>> 0;
  return value === 0 ? 0x6d2b79f5 : value;
}

/** Mulberry32. The output is mixed so neighbouring seeds give unrelated values. */
export function nextRandom(state: number): { state: number; value: number } {
  const next = (state + 0x6d2b79f5) >>> 0;
  let mixed = Math.imul(next ^ (next >>> 15), next | 1);
  mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
  return { state: next, value: ((mixed ^ (mixed >>> 14)) >>> 0) / 0x1_0000_0000 };
}
