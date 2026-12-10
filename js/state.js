/**
 * The one game state, shared by every module. It is plain JSON so the
 * viewer can snapshot it. The object itself is never replaced: use reset().
 *
 * phase: "intent" | "shuffle" | "pick" | "read" | "duel"
 */
import { newDeck } from "./core/deck.js";

export const state = {};

export function reset(next) {
  for (const k of Object.keys(state)) delete state[k];
  Object.assign(state, next);
}

/** A new reading. keep carries the intention and spread over to the next one. */
export function freshReading(keep) {
  return {
    phase: "intent",
    intention: keep ? keep.intention : "",
    spread: keep ? keep.spread : "road",
    deck: newDeck(),
    shuffles: 0,
    taken: [],
    picks: [],
    flipped: [],
    guess: [],
    opts: [],
    sel: 0,
  };
}
