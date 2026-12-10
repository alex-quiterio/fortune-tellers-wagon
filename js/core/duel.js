/**
 * Rules of the duel against the teller. No DOM in here.
 *
 * A duel is { deck, you, her, sy, sh, pot, n, over, hers, hint, mine, res, worth }:
 * hands and deck hold card indexes, sy/sh are the scores, pot is what the
 * current trick is worth, hers/mine are the cards on the cloth.
 */
import { CARDS, isMajor, rankOf } from "../data/cards.js";
import { rnd, ri, mix } from "./random.js";

export const HAND_SIZE = 5;
export const WIN_AT = 5;
export const PRIZE = 3;
const ELEMENT_BONUS = 4;

/** Suit index -> the suit it beats. 0 wands, 1 cups, 2 swords, 3 pentacles. */
export const BEATS = { 1: 0, 0: 3, 3: 2, 2: 1 };
const WHY_ELEMENT = ["fire melts the coin", "water quenches fire", "the blade shatters the cup", "the coin blunts the blade"];

/** Rough strength, used only by the teller to sort her hand. */
const power = (c) => (c === 0 ? 8 : isMajor(c) ? 15 + c : rankOf(c));

/** Compare card a with card b. w is 1 when a wins, -1 when b wins, 0 for a tie. */
export function clash(a, b) {
  const A = CARDS[a];
  const B = CARDS[b];
  const am = isMajor(a);
  const bm = isMajor(b);
  if (am && bm) {
    if (a === 0 || b === 0) return { w: a === 0 ? 1 : -1, why: "The Fool slips past every other trump." };
    return { w: a > b ? 1 : -1, why: `Trump ${Math.max(a, b)} outranks trump ${Math.min(a, b)}.` };
  }
  if (am || bm) {
    const trump = am ? a : b;
    const trumpWins = trump !== 0;
    return {
      w: trumpWins === am ? 1 : -1,
      why: trumpWins ? "A great trump beats any suit card." : "The Fool trips over any suit card.",
    };
  }
  const bonusA = BEATS[A.suit] === B.suit;
  const bonusB = BEATS[B.suit] === A.suit;
  const ra = rankOf(a);
  const rb = rankOf(b);
  const pa = ra + (bonusA ? ELEMENT_BONUS : 0);
  const pb = rb + (bonusB ? ELEMENT_BONUS : 0);
  const tell = (C, r, p, bonus) =>
    `${C.name} counts ${p}${bonus ? ` (${r} plus ${ELEMENT_BONUS}, because ${WHY_ELEMENT[C.suit]})` : ""}`;
  return { w: Math.sign(pa - pb), why: `${tell(A, ra, pa, bonusA)}; ${tell(B, rb, pb, bonusB)}.` };
}

/** One true hint about a face-down card: its suit, or how big it is. */
export function hintFor(c) {
  if (isMajor(c)) return rnd() < 0.5 ? "It is one of the great trumps." : "It answers to no suit.";
  if (rnd() < 0.5) {
    return ["It burns: my card is a Wand.", "It is wet: my card is a Cup.", "It cuts: my card is a Sword.", "It clinks: my card is a Pentacle."][CARDS[c].suit];
  }
  const r = rankOf(c);
  if (r <= 5) return "It is a small card, five or under.";
  if (r <= 10) return "It is a middling card, six to ten.";
  return "A face looks out of it: Page, Knight, Queen or King.";
}

/** The teller lays a card face down. She commits before seeing yours. */
export function tellerPlays(D) {
  const hand = D.her.slice().sort((x, y) => power(x) - power(y));
  const r = rnd();
  const c = r < 0.2 ? hand[0] : r < 0.45 ? hand[hand.length - 1] : hand[ri(hand.length)];
  D.her.splice(D.her.indexOf(c), 1);
  D.hers = c;
  D.hint = hintFor(c);
  D.mine = null;
  D.res = null;
}

export function newDuel() {
  const deck = mix(CARDS.map((_, i) => i));
  const D = { deck, you: deck.splice(0, HAND_SIZE), her: deck.splice(0, HAND_SIZE), sy: 0, sh: 0, pot: 1, n: 1, over: false };
  tellerPlays(D);
  return D;
}

/** Answer the teller's card with card c from your hand. Returns false if the move is not allowed. */
export function playCard(D, c) {
  if (D.over || D.mine !== null || !D.you.includes(c)) return false;
  D.you.splice(D.you.indexOf(c), 1);
  D.mine = c;
  D.res = clash(c, D.hers);
  D.worth = D.pot;
  if (D.res.w > 0) {
    D.sy += D.pot;
    D.pot = 1;
  } else if (D.res.w < 0) {
    D.sh += D.pot;
    D.pot = 1;
  } else {
    D.pot++;
  }
  if (D.sy >= WIN_AT || D.sh >= WIN_AT || (!D.you.length && !D.deck.length)) D.over = true;
  return true;
}

/** Both draw a card and the teller lays her next one. */
export function nextTrick(D) {
  if (D.over || D.mine === null) return false;
  if (D.deck.length) D.you.push(D.deck.shift());
  if (D.deck.length) D.her.push(D.deck.shift());
  D.n++;
  tellerPlays(D);
  return true;
}

export const playerWon = (D) => D.over && D.sy > D.sh;
