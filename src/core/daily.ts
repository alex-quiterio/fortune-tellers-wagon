/** The card of the day: one card, drawn once, kept until the date changes. No DOM in here. */
import { newDeck, scatter } from "./deck.ts";
import type { Drawn } from "../types.ts";

export interface DailyCard extends Drawn {
  /** The local calendar day it was drawn on, as YYYY-MM-DD. */
  day: string;
}

/** A date as its local calendar day, YYYY-MM-DD. */
export function dayKey(date: Date): string {
  const two = (n: number): string => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

/** Draw one card from a freshly scattered deck for the given day. */
export function drawDaily(day: string): DailyCard {
  return { ...scatter(newDeck())[0], day };
}

/** The saved card if it is a real card drawn on this day, else null. */
export function dailyFor(saved: unknown, day: string, deckSize: number): DailyCard | null {
  if (typeof saved !== "object" || saved === null) return null;
  const { c, r, day: on } = saved as Partial<DailyCard>;
  if (on !== day || typeof r !== "boolean" || !Number.isInteger(c) || c! < 0 || c! >= deckSize) return null;
  return { c: c!, r, day };
}
