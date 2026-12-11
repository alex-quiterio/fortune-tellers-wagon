/** Shared shapes. Everything in the game state is plain JSON. */

/** A card drawn for a reading: which card, and whether it lies reversed. */
export interface Drawn {
  c: number;
  r: boolean;
}

export type Phase = "intent" | "shuffle" | "pick" | "read" | "duel" | "book";

/** A card as it fights in the duel. */
export interface Fighter {
  c: number;
  name: string;
  kind: "number" | "court" | "trump";
  /** Ace 1 … King 14, or null for a Major Arcana card. */
  rank: number | null;
  /** Null for the Wheel, whose power is rolled. */
  base: number | null;
  /** 0 fire, 1 water, 2 air, 3 earth. */
  el: number;
  /** What the winner scores when this card falls, before abilities. */
  price: number;
  key: string | null;
  ability: string | null;
  text: string | null;
}

/** What a fight needs to know beyond the two cards. a is the first card, b the second. */
export interface FightContext {
  sa?: number;
  sb?: number;
  buffA?: number;
  buffB?: number;
  pot?: number;
}

export interface FightSide {
  power: number;
  /** How the power added up, line by line. */
  log: string[];
}

export interface Resolution {
  /** 1 when a wins, -1 when b wins, 0 for a tie. */
  w: number;
  a: FightSide;
  b: FightSide;
  rule: string | null;
  /** Points gained by [a, b]. */
  gain: number[];
  /** Points lost by [a, b]. */
  strip: number[];
  notes: string[];
  /** What carries into the next trick, each as [a, b]. */
  after: { buff: number[]; draw: number[]; sight: boolean[] };
}

export interface Sides {
  you: number;
  her: number;
}

export interface Duel {
  v: number;
  deck: number[];
  you: number[];
  her: number[];
  sy: number;
  sh: number;
  pot: number;
  n: number;
  over: boolean;
  buff: Sides;
  draw: Sides;
  /** The teller's card on the cloth. */
  hers: number;
  hint: string | null;
  faceUp: boolean;
  sightNext: boolean;
  noHintNext: boolean;
  /** Your card on the cloth, or null until you play. */
  mine: number | null;
  res: Resolution | null;
}

export interface GameState {
  phase: Phase;
  intention: string;
  spread: string;
  /** Birth date as yyyy-mm-dd, or "". */
  birth: string;
  deck: Drawn[];
  shuffles: number;
  /** Deck positions already drawn from the fan. */
  taken: number[];
  picks: Drawn[];
  flipped: boolean[];
  /** Per place: true or false once a riddle was answered, null if it was skipped. */
  guess: (boolean | null)[];
  /** Per place: the three cards offered as riddle answers. */
  opts: (number[] | undefined)[];
  sel: number;
  duel?: Duel;
  /** The card book: which card is open and which group is shown. */
  book?: { sel: number; group: string };
  /** The reading phase to return to from the duel or the book. */
  back?: Phase;
}

export interface CardLore {
  number: string;
  stars: string;
  light: string | null;
  shadow: string | null;
  deep: string;
  picture: string | null;
  love: string;
  work: string;
  advice: string;
  ask: string;
}

export interface NumberReading {
  quint: { total: number; trump: number; root: number };
  lines: string[];
}
