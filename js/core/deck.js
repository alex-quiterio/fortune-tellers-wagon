/**
 * The reading deck and its shuffles. A deck is an array of { c, r }:
 * c is the card index, r is true when the card lies reversed.
 * Every shuffle is pure: it returns a new deck and leaves its input alone.
 */
import { rnd, ri, mix } from "./random.js";

export const DECK_SIZE = 78;
const REVERSED_CHANCE = 0.3;

export function newDeck() {
  return mix(Array.from({ length: DECK_SIZE }, (_, c) => ({ c, r: rnd() < REVERSED_CHANCE })));
}

/** Split near the middle and let the halves fall together. */
export function riffle(deck) {
  const cut = 33 + ri(13);
  const left = deck.slice(0, cut);
  const right = deck.slice(cut);
  const out = [];
  while (left.length || right.length) {
    out.push(rnd() < left.length / (left.length + right.length) ? left.shift() : right.shift());
  }
  return out;
}

/** Drop small packets from the top onto a new pile. */
export function overhand(deck) {
  const src = deck.slice();
  const out = [];
  while (src.length) out.unshift(...src.splice(0, 1 + ri(9)));
  return out;
}

/** Wash the cards on the cloth: full shuffle, and some cards turn on their heads. */
export function scatter(deck) {
  return mix(deck.map((x) => ({ c: x.c, r: rnd() < 0.35 ? !x.r : x.r })));
}

/** Cut in three and put the chosen pile (0, 1 or 2) on top. */
export function cutDeck(deck, pile) {
  const a = 22 + ri(9);
  const b = 48 + ri(9);
  const piles = [deck.slice(0, a), deck.slice(a, b), deck.slice(b)];
  return piles[pile].concat(...piles.filter((_, i) => i !== pile));
}
