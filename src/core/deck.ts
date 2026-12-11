/**
 * The reading deck and its shuffles.
 * Every shuffle is pure: it returns a new deck and leaves its input alone.
 */
import { rnd, ri, mix } from "./random.ts";
import type { Drawn } from "../types.ts";

export const DECK_SIZE = 78;
const REVERSED_CHANCE = 0.3;

export function newDeck(): Drawn[] {
  return mix(Array.from({ length: DECK_SIZE }, (_, c) => ({ c, r: rnd() < REVERSED_CHANCE })));
}

/** Split near the middle and let the halves fall together. */
export function riffle(deck: Drawn[]): Drawn[] {
  const cut = 33 + ri(13);
  const left = deck.slice(0, cut);
  const right = deck.slice(cut);
  const out: Drawn[] = [];
  while (left.length || right.length) {
    const fromLeft = rnd() < left.length / (left.length + right.length);
    out.push((fromLeft ? left.shift() : right.shift())!);
  }
  return out;
}

/** Drop small packets from the top onto a new pile. */
export function overhand(deck: Drawn[]): Drawn[] {
  const src = deck.slice();
  const out: Drawn[] = [];
  while (src.length) out.unshift(...src.splice(0, 1 + ri(9)));
  return out;
}

/** Wash the cards on the cloth: full shuffle, and some cards turn on their heads. */
export function scatter(deck: Drawn[]): Drawn[] {
  return mix(deck.map((x) => ({ c: x.c, r: rnd() < 0.35 ? !x.r : x.r })));
}

/** Cut in three and put the chosen pile (0, 1 or 2) on top. */
export function cutDeck(deck: Drawn[], pile: number): Drawn[] {
  const a = 22 + ri(9);
  const b = 48 + ri(9);
  const piles = [deck.slice(0, a), deck.slice(a, b), deck.slice(b)];
  return piles[pile].concat(...piles.filter((_, i) => i !== pile));
}
