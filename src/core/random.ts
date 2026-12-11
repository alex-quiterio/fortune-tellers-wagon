/** Randomness for shuffling. Uses the crypto source where there is one. */
export function rnd(): number {
  const a = new Uint32Array(1);
  try {
    crypto.getRandomValues(a);
    return a[0] / 4294967296;
  } catch {
    return Math.random();
  }
}

/** Random integer in [0, n). */
export const ri = (n: number): number => Math.floor(rnd() * n);

/** Fisher-Yates shuffle, in place. Returns the same array. */
export function mix<T>(a: T[]): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = ri(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
