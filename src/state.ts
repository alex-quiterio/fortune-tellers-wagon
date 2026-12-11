/**
 * The one game state, shared by every module. It is plain JSON so the
 * viewer can snapshot it. The object itself is never replaced: use reset().
 */
import { newDeck } from "./core/deck.ts";
import type { GameState } from "./types.ts";

export const state = {} as GameState;

export function reset(next: GameState): void {
  for (const k of Object.keys(state)) delete (state as unknown as Record<string, unknown>)[k];
  Object.assign(state, next);
}

/** A new reading. keep carries the intention, spread and birth date over to the next one. */
export function freshReading(keep?: Partial<Pick<GameState, "intention" | "spread" | "birth">>): GameState {
  return {
    phase: "intent",
    intention: keep?.intention ?? "",
    spread: keep?.spread ?? "road",
    birth: keep?.birth ?? "",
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
