/** Looking cards up in the card book. No DOM in here. */
import { CARDS, SUITS, isMajor, rankOf } from "../data/cards.ts";
import { cardLore } from "./numerology.ts";

export interface BookGroup {
  key: string;
  name: string;
}

/** The shelves of the book: everything, the Major Arcana cards, then one per suit. */
export const BOOK_GROUPS: BookGroup[] = [
  { key: "all", name: "All 78" },
  { key: "trumps", name: "Major Arcana" },
  ...SUITS.map((s, i) => ({ key: String(i), name: s.name })),
];

/** Where a card sits in the deck, in words: "Major Arcana 16" or "Seven of the suit of water". */
export function cardPlace(c: number): string {
  if (isMajor(c)) return `Major Arcana ${c}`;
  const suit = SUITS[CARDS[c].suit];
  const rank = rankOf(c);
  const kind = rank === 1 ? "The Ace" : rank > 10 ? "A court card" : `Number ${rank}`;
  return `${kind} of ${suit.name}, the suit of ${suit.el}`;
}

const inGroup = (c: number, group: string): boolean =>
  group === "all" || (group === "trumps" ? isMajor(c) : String(CARDS[c].suit) === group);

/** Card indexes in a group whose name, meanings or lore contain every word of the query. Cards matching by name come first. */
export function findCards(group: string, query: string): number[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shelf = CARDS.map((_, c) => c).filter((c) => inGroup(c, group));
  if (!words.length) return shelf;
  const has = (text: string): boolean => words.every((w) => text.toLowerCase().includes(w));
  const byName = shelf.filter((c) => has(CARDS[c].name));
  const byText = shelf.filter((c) => {
    if (byName.includes(c)) return false;
    const card = CARDS[c];
    const lore = cardLore(c);
    return has(
      [card.name, card.up, card.rev, card.riddle, lore.stars, lore.light, lore.shadow, lore.love, lore.work, lore.advice].join(" "),
    );
  });
  return [...byName, ...byText];
}
