/**
 * Numerology for the readings, and the deeper lore of each card. No DOM in here.
 *
 * Conventions: a Major Arcana card counts its own number, a suit card Ace to Ten counts
 * its rank, and the court cards stand outside the count. A sum is reduced by
 * adding its digits. 22 stands for The Fool.
 */
import { MAJORS, CARDS, isMajor, rankOf } from "../data/cards.ts";
import { CARD_DEPTH, MINOR_DEPTH } from "../data/depth.ts";
import {
  NUMBERS,
  NUMBER_WORDS,
  MASTERS,
  REPEATS,
  MAJOR_LORE,
  SUIT_LORE,
  RANK_LORE,
  COURT_ELEMENT,
  DECANS,
  MINOR_ASKS,
} from "../data/lore.ts";
import type { Drawn, CardLore, NumberReading } from "../types.ts";

export const digitSum = (n: number): number =>
  String(Math.abs(n))
    .split("")
    .reduce((sum, d) => sum + Number(d), 0);

/** Reduce to a single digit, 0 to 9. */
export function root(n: number): number {
  while (n > 9) n = digitSum(n);
  return n;
}

/** Reduce to the number of a Major Arcana card, 0 to 21. */
export function toTrump(n: number): number {
  while (n > 22) n = digitSum(n);
  return n === 22 ? 0 : n;
}

/** How a number reduces, as text: 19 -> "1 + 9 = 10, 1 + 0 = 1". Empty for a single digit. */
export function reductionSteps(n: number): string {
  const steps: string[] = [];
  while (n > 9) {
    const next = digitSum(n);
    steps.push(`${String(n).split("").join(" + ")} = ${next}`);
    n = next;
  }
  return steps.join(", ");
}

/** The number a card carries, or null for a court card. */
export function cardNumber(c: number): number | null {
  if (isMajor(c)) return c;
  const rank = rankOf(c);
  return rank <= 10 ? rank : null;
}

/** Add up a spread. trump is the quintessence: the Major Arcana card standing behind the whole reading. */
export function quintessence(picks: Drawn[]): { total: number; trump: number; root: number } {
  const total = picks.reduce((sum, p) => sum + (cardNumber(p.c) ?? 0), 0);
  return { total, trump: toTrump(total), root: root(total) };
}

/** Ranks that appear more than once among the suit cards: [{ rank, count }], most frequent first. */
export function repeats(picks: Drawn[]): { rank: number; count: number }[] {
  const count: Record<number, number> = {};
  picks.forEach((p) => {
    if (!isMajor(p.c)) count[rankOf(p.c)] = (count[rankOf(p.c)] || 0) + 1;
  });
  return Object.entries(count)
    .filter(([, n]) => n >= 2)
    .map(([rank, n]) => ({ rank: Number(rank), count: n }))
    .sort((a, b) => b.count - a.count || a.rank - b.rank);
}

/** Pythagorean number of a phrase: A=1 … I=9, J=1 … Returns null when there are no letters. */
export function wordNumber(text: string): { total: number; root: number } | null {
  const letters = String(text)
    .normalize("NFD")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
  if (!letters) return null;
  const total = [...letters].reduce((sum, ch) => sum + ((ch.charCodeAt(0) - 97) % 9) + 1, 0);
  return { total, root: root(total) };
}

const isDate = (iso: string | undefined): iso is string => /^\d{4}-\d{2}-\d{2}$/.test(iso || "");

/** Life path from a date like "1990-07-14". Master numbers 11, 22 and 33 are kept whole. Null for a bad date. */
export function lifePath(iso: string | undefined): { total: number; number: number } | null {
  if (!isDate(iso)) return null;
  const total = digitSum(Number(iso.replace(/-/g, "")));
  let number = total;
  while (number > 9 && !MASTERS[number]) number = digitSum(number);
  return { total, number };
}

/** Birth cards from a date: the trump its digits reduce to, then the trumps that one reduces to. */
export function birthCards(iso: string | undefined): number[] {
  if (!isDate(iso)) return [];
  const cards = [toTrump(digitSum(Number(iso.replace(/-/g, ""))))];
  while (cards[cards.length - 1] > 9) cards.push(digitSum(cards[cards.length - 1]));
  return cards;
}

const COUNT_WORD = ["", "", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const RANK_PLURAL = [
  "",
  "Aces",
  "Twos",
  "Threes",
  "Fours",
  "Fives",
  "Sixes",
  "Sevens",
  "Eights",
  "Nines",
  "Tens",
  "Pages",
  "Knights",
  "Queens",
  "Kings",
];
const joinNames = (list: string[]): string => (list.length > 1 ? `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}` : list[0]);

/**
 * What the numbers say about a whole reading.
 * Returns { quint: { total, trump, root }, lines: [text] }.
 */
export function numberReading(picks: Drawn[], intention: string, birth?: string): NumberReading {
  const quint = quintessence(picks);
  const q = CARDS[quint.trump];
  const lines: string[] = [];
  const counted =
    picks.length > 1 ? "Add the numbers on the cards, letting the faces count nothing, and you get" : "The number on the card is";
  const reduced = quint.total > 22 ? `, which reduces to ${quint.trump}` : quint.total === 22 ? ", the number of the Fool" : "";
  lines.push(
    `${counted} ${quint.total}${reduced}: ${q.name}. This is the quintessence, the Major Arcana card standing behind the whole reading. ${q.up}`,
  );
  if (quint.total > 9)
    lines.push(`Taken down to one digit (${reductionSteps(quint.total)}), the reading is a ${quint.root}. ${NUMBERS[quint.root]}`);

  repeats(picks).forEach(({ rank, count }) => {
    lines.push(`${COUNT_WORD[count] || count} ${RANK_PLURAL[rank]} on the cloth: ${REPEATS[rank]}.`);
  });

  const word = wordNumber(intention);
  if (word) {
    const echo = word.root === quint.root ? " The cards answer in the same number, which is worth noticing." : "";
    lines.push(
      `The letters of your question add to ${word.total}, a ${word.root}: you asked in the key of ${NUMBER_WORDS[word.root]}.${echo}`,
    );
  }

  const path = lifePath(birth);
  if (path) {
    const meaning = MASTERS[path.number] || NUMBER_WORDS[path.number];
    const born = birthCards(birth);
    const onTable = born.filter((c) => picks.some((p) => p.c === c));
    lines.push(
      `Your birth date gives a life path of ${path.number}: ${meaning}. Your birth ${born.length > 1 ? "cards are" : "card is"} ${joinNames(born.map((c) => CARDS[c].name))}.` +
        (onTable.length
          ? ` ${joinNames(onTable.map((c) => CARDS[c].name))} ${onTable.length > 1 ? "are" : "is"} on the cloth tonight, so give ${onTable.length > 1 ? "them" : "it"} double attention.`
          : ""),
    );
  }
  return { quint, lines };
}

/** The number line for one card: what it counts and what that number means. */
function numberLine(c: number): string {
  const n = cardNumber(c);
  if (n === null) {
    const rank = rankOf(c);
    const suit = SUIT_LORE[CARDS[c].suit];
    return `The court cards stand outside the count. This one is ${COURT_ELEMENT[rank]} of ${suit.element[0].toUpperCase()}${suit.element.slice(1)}: ${COURT_ELEMENT[rank].toLowerCase()} working through ${suit.element}.`;
  }
  if (n <= 9) return `${n}. ${NUMBERS[n]}`;
  const r = root(n);
  const kin = isMajor(c) ? ` It shares that root with ${CARDS[r].name}.` : "";
  return `${n} reduces to ${r} (${reductionSteps(n)}). ${NUMBERS[r]}${kin}`;
}

/**
 * Everything deeper there is to say about one card.
 * Returns { number, stars, light, shadow, deep, picture, ask }; light, shadow and picture are null for suit cards.
 */
export function cardLore(c: number): CardLore {
  const [love, work, advice] = CARD_DEPTH[c];
  if (isMajor(c)) {
    const [stars, light, shadow, deep, picture, ask] = MAJOR_LORE[c];
    return { number: numberLine(c), stars, light, shadow, deep, picture, love, work, advice, ask };
  }
  const rank = rankOf(c);
  const s = CARDS[c].suit;
  const suit = SUIT_LORE[s];
  const stars = rank === 1 ? `The root of ${suit.element}` : rank <= 10 ? DECANS[s][rank - 2] : `${COURT_ELEMENT[rank]} of ${suit.element}`;
  const deep = `${RANK_LORE[rank]} This suit is ${suit.element}, and it rules ${suit.realm}.`;
  const [light, shadow, picture] = MINOR_DEPTH[c - MAJORS];
  return { number: numberLine(c), stars, light, shadow, deep, picture, love, work, advice, ask: MINOR_ASKS[s][rank - 1] };
}
