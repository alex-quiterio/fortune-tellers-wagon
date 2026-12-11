/** Reading logic that needs no DOM: riddle options, the closing summary, the plain-text reading. */
import { CARDS, SUITS } from "../data/cards.ts";
import { SPREADS } from "../data/spreads.ts";
import { ri, mix } from "./random.ts";
import type { Drawn } from "../types.ts";

/** Three card indexes to guess from: the right one, one of its own suit, one from anywhere. */
export function riddleOptions(card: number): number[] {
  const sameSuit = CARDS.map((_, j) => j).filter((j) => j !== card && CARDS[j].suit === CARDS[card].suit);
  const a = sameSuit[ri(sameSuit.length)];
  let b: number;
  do {
    b = ri(CARDS.length);
  } while (b === card || b === a);
  return mix([card, a, b]);
}

const meaning = (pick: Drawn): string => (pick.r ? CARDS[pick.c].rev : CARDS[pick.c].up);

/** The teller's last word: what the spread says as a whole. */
export function summaryLines(spreadKey: string, picks: Drawn[]): string[] {
  const spread = SPREADS[spreadKey];
  const n = picks.length;
  const majors = picks.filter((x) => CARDS[x.c].suit < 0).length;
  const reversed = picks.filter((x) => x.r).length;
  const bySuit = [0, 0, 0, 0];
  picks.forEach((x) => {
    const s = CARDS[x.c].suit;
    if (s >= 0) bySuit[s]++;
  });
  const top = Math.max(...bySuit);
  const lines: string[] = [];
  if (n > 1) {
    if (majors * 2 >= n)
      lines.push(`${majors} of your ${n} cards come from the Major Arcana. Large forces are moving here, bigger than one week's choices.`);
    else if (majors === 0) lines.push("No Major Arcana cards came. This is everyday matter, and it sits in your own hands.");
    if (top >= 2 && bySuit.filter((x) => x === top).length === 1) lines.push(SUITS[bySuit.indexOf(top)].say);
    if (reversed * 2 > n)
      lines.push("Most of the cards arrived on their heads. Much of this is turned inward, or waiting on you to unblock it.");
    else if (reversed === 0) lines.push("Every card stands upright. The way is open and the energy runs clean.");
  }
  const last = picks[n - 1];
  const name = CARDS[last.c].name + (last.r ? " reversed" : "");
  lines.push(
    n > 1
      ? `The card to carry out of the wagon is ${name}, in the place of “${spread.pos[n - 1][2]}”. ${meaning(last)}`
      : `Carry ${name} with you today. ${meaning(last)}`,
  );
  return lines;
}

/** The whole reading as plain text, for the Copy button. */
export function readingText(spreadKey: string, picks: Drawn[], intention: string): string {
  const spread = SPREADS[spreadKey];
  const head = `${spread.name} — ${intention || "an open question"}`;
  const body = spread.pos.map((p, i) => {
    const pick = picks[i];
    return `${i + 1}. ${p[2]}: ${CARDS[pick.c].name}${pick.r ? " (reversed)" : ""}\n   ${meaning(pick)}`;
  });
  return [head, "", ...body].join("\n");
}
