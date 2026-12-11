/**
 * Rules of the duel against the teller. No DOM in here.
 *
 * Every card is a fighter: a base power, an element, a price on its head
 * (what the winner scores when it falls) and, for Aces, faces and trumps,
 * an ability. resolve() fights two cards and says who scores what.
 *
 * A duel is { v, deck, you, her, sy, sh, pot, n, over, buff, hers, hint,
 * faceUp, mine, res, ... }: hands and deck hold card indexes, sy/sh are the
 * scores, pot is what a tie left on the table.
 */
import { CARDS, isMajor, rankOf } from "../data/cards.ts";
import type { Card } from "../data/cards.ts";
import { rnd, ri, mix } from "./random.ts";
import type { Duel, Fighter, FightContext, Resolution } from "../types.ts";

export const DUEL_VERSION = 2;
export const HAND_SIZE = 5;
export const WIN_AT = 21;
export const PRIZE = 3;
export const ELEMENT_BONUS = 3;
export const TIE_POT = 2;
const PRICE: Record<Fighter["kind"], number> = { number: 2, court: 3, trump: 5 };

/** Element index doubles as suit index: 0 wands/fire, 1 cups/water, 2 swords/air, 3 pentacles/earth. */
export const ELEMENTS = ["Fire", "Water", "Air", "Earth"];
/** Element -> the element it beats. */
export const BEATS: Record<number, number> = { 1: 0, 0: 3, 3: 2, 2: 1 };
const WHY_ELEMENT = ["Fire scorches earth", "Water quenches fire", "Wind whips the water", "Earth swallows the wind"];

/** The Major Arcana cards, in order: [base power, element, ability key, ability name, what it does]. */
const TRUMPS: [base: number | null, element: number, key: string, ability: string, text: string][] = [
  [0, 2, "fool", "Wild leap", "Beats every Major Arcana card. Loses to every suit card."],
  [11, 2, "sleight", "Sleight", "Against a suit card he wears its power, plus 1."],
  [
    10,
    1,
    "sight",
    "Second sight",
    "Win or lose: played by you, the teller's next card lies face up. Played by her, her next card comes with no hint.",
  ],
  [12, 3, "harvest", "Harvest", "A win scores 2 more."],
  [14, 0, "fortress", "Fortress", "If he falls, the winner scores only 2."],
  [11, 3, "blessing", "Blessing", "Win or lose, the next card from the same hand fights with 3 more."],
  [10, 2, "charm", "Charm", "6 more against a Page, Knight, Queen or King."],
  [13, 1, "overrun", "Overrun", "A win by 4 or more scores 2 more."],
  [11, 0, "courage", "Courage", "5 more against any card with a higher base power."],
  [10, 3, "lantern", "Lantern", "5 more while his side is behind on points."],
  [null, 0, "spin", "Spin", "Its power is rolled as it turns: anything from 6 to 16."],
  [12, 2, "scales", "Blind scales", "The rival's ability does not count, and nobody gets an element bonus."],
  [8, 1, "surrender", "Surrender", "If he falls, his own side scores 3 and the winner scores nothing."],
  [14, 1, "reap", "Reap", "A win also strips 2 points from the rival."],
  [12, 0, "measure", "Measure", "Wins ties. No element bonus can be used against her."],
  [13, 3, "bargain", "Bargain", "Doubles the stake: a win scores double, and he falls for double."],
  [16, 0, "ruin", "Ruin", "The strongest card there is, but playing it costs its own side 1 point."],
  [11, 2, "hope", "Hope", "If she falls, her side still scores 2."],
  [12, 1, "moonlight", "Moonlight", "Rival number cards count backwards: a Ten counts 1, an Ace counts 10."],
  [15, 0, "radiance", "Radiance", "A win scores 1 more."],
  [13, 0, "rise", "Rise", "On a win, its side draws an extra card."],
  [14, 3, "whole", "Wholeness", "3 more against every suit card, and no element bonus can be used against her."],
];
/** Abilities of suit cards, by rank. */
const RANK_ABILITY: Record<number, [string, string, string]> = {
  1: ["giant", "Giant-killer", "Beats any card with a base power of 13 or more."],
  11: ["slip", "Slip away", "Falls for nothing."],
  12: ["charge", "Charge", "A win scores 1 more."],
  13: ["grace", "Grace", "If she falls, the winner scores only 1."],
  14: ["crown", "Crown", "Wins ties."],
};
const WHEEL_AVERAGE = 11;

function makeFighter(card: Card, c: number): Fighter {
  if (isMajor(c)) {
    const [base, el, key, ability, text] = TRUMPS[c];
    return { c, name: card.name, kind: "trump", rank: null, base, el, price: PRICE.trump, key, ability, text };
  }
  const rank = rankOf(c);
  const [key, ability, text]: [string | null, string | null, string | null] = RANK_ABILITY[rank] ?? [null, null, null];
  const kind: Fighter["kind"] = rank > 10 ? "court" : "number";
  return { c, name: card.name, kind, rank, base: rank, el: card.suit, price: PRICE[kind], key, ability, text };
}
const FIGHTERS = CARDS.map(makeFighter);

/** The fighter for card index c. base is null for the Wheel, whose power is rolled. */
export const fighter = (c: number): Fighter => FIGHTERS[c];

/** What the winner scores when this card falls, before the winner's own bonuses. */
export function fallsFor(f: Fighter): number {
  const special: Record<string, number> = { slip: 0, grace: 1, fortress: 2, surrender: 0, bargain: f.price * 2 };
  return f.key !== null && f.key in special ? special[f.key] : f.price;
}

const rollWheel = (): number => 6 + ri(11);

/**
 * Fight card a against card b.
 * ctx: { sa, sb } scores, { buffA, buffB } power carried over from a Blessing, pot from earlier ties.
 * Returns { w, a: { power, log }, b: { power, log }, rule, gain: [a, b], strip: [a, b], notes, after }.
 * w is 1 when a wins, -1 when b wins, 0 for a tie. strip is points a side loses.
 */
export function resolve(a: number, b: number, ctx: FightContext = {}, roll: () => number = rollWheel): Resolution {
  const { sa = 0, sb = 0, buffA = 0, buffB = 0, pot = 0 } = ctx;
  const F = [fighter(a), fighter(b)];
  const scales = F[0].key === "scales" || F[1].key === "scales";
  /* a card facing Blind scales fights without its ability */
  const key = [F[1].key === "scales" ? null : F[0].key, F[0].key === "scales" ? null : F[1].key];
  const log: string[][] = [[], []];
  const notes: string[] = [];

  /* 1. base power */
  const base = [0, 1].map((i) => {
    const f = F[i];
    let v = f.base ?? WHEEL_AVERAGE;
    if (f.key === "spin") {
      v = key[i] ? roll() : WHEEL_AVERAGE;
      log[i].push(key[i] ? `Spin: the Wheel lands on ${v}` : `The Wheel is held still at ${v}`);
    } else {
      log[i].push(`Base power ${v}`);
    }
    if (key[1 - i] === "moonlight" && f.kind === "number") {
      v = 11 - (f.rank ?? 0);
      log[i].push(`Moonlight turns it upside down: it counts ${v}`);
    }
    return v;
  });

  /* 2. bonuses */
  const score = [sa, sb];
  const buff = [buffA, buffB];
  const power = [0, 1].map((i) => {
    const f = F[i];
    const r = F[1 - i];
    const k = key[i];
    const kr = key[1 - i];
    let p = base[i];
    const add = (n: number, why: string) => {
      p += n;
      log[i].push(`${why}: +${n}`);
    };
    if (k === "sleight" && r.kind !== "trump") {
      p = base[1 - i] + 1;
      log[i].push(`Sleight: he wears the rival's ${base[1 - i]}, plus 1`);
    }
    if (!scales && BEATS[f.el] === r.el && kr !== "measure" && kr !== "whole") add(ELEMENT_BONUS, WHY_ELEMENT[f.el]);
    if (k === "whole" && r.kind !== "trump") add(3, "Wholeness");
    if (k === "charm" && r.kind === "court") add(6, "Charm");
    if (k === "courage" && base[1 - i] > base[i]) add(5, "Courage");
    if (k === "lantern" && score[i] < score[1 - i]) add(5, "Lantern");
    if (buff[i]) add(buff[i], "Blessing carried over");
    return p;
  });

  /* 3. who wins */
  let w: number;
  let rule: string | null = null;
  const fool = key.indexOf("fool");
  const giant = [0, 1].map((i) => key[i] === "giant" && base[1 - i] >= 13);
  if (fool >= 0) {
    const beatsTrump = F[1 - fool].kind === "trump";
    w = (fool === 0) === beatsTrump ? 1 : -1;
    rule = beatsTrump ? "Wild leap: the Fool slips past every Major Arcana card." : "The Fool trips over any suit card.";
  } else if (giant[0] !== giant[1]) {
    w = giant[0] ? 1 : -1;
    rule = "Giant-killer: the Ace topples anything of 13 or more.";
  } else {
    w = Math.sign(power[0] - power[1]);
    if (w === 0) {
      const breaks = key.map((k) => k === "crown" || k === "measure");
      if (breaks[0] !== breaks[1]) {
        w = breaks[0] ? 1 : -1;
        rule = `${F[breaks[0] ? 0 : 1].ability}: ${F[breaks[0] ? 0 : 1].name} wins the tie.`;
      }
    }
  }

  /* 4. who scores */
  const gain = [0, 0];
  const strip = [0, 0];
  if (w !== 0) {
    const wi = w > 0 ? 0 : 1;
    const li = 1 - wi;
    const kw = key[wi];
    const kl = key[li];
    const L = F[li];
    let pts = L.price;
    notes.push(`${L.name} falls for ${pts}.`);
    const set = (n: number, why: string) => {
      pts = n;
      notes.push(why);
    };
    if (kl === "slip") set(0, "Slip away: the Page gets clear and falls for nothing.");
    else if (kl === "grace") set(1, "Grace: the Queen gives up only 1.");
    else if (kl === "fortress") set(2, "Fortress: the Emperor gives up only 2.");
    else if (kl === "surrender") {
      set(0, "Surrender: the Hanged Man gives the winner nothing and earns his own side 3.");
      gain[li] += 3;
    }
    if (kl === "bargain" || kw === "bargain") {
      pts *= 2;
      notes.push("Bargain: the Devil doubles the stake.");
    }
    const more = (n: number, why: string) => {
      pts += n;
      notes.push(`${why}: ${n} more.`);
    };
    if (kw === "harvest") more(2, "Harvest");
    if (kw === "charge") more(1, "Charge");
    if (kw === "radiance") more(1, "Radiance");
    if (kw === "overrun" && power[wi] - power[li] >= 4) more(2, "Overrun");
    if (pot) more(pot, "The pot left by the tie");
    gain[wi] += pts;
    if (kl === "hope") {
      gain[li] += 2;
      notes.push("Hope: the Star's side still scores 2.");
    }
    if (kw === "reap") {
      strip[li] += 2;
      notes.push("Reap: Death strips 2 points from the loser.");
    }
  } else {
    notes.push(`A tie. ${TIE_POT} points stay on the cloth for the next winner.`);
  }
  key.forEach((k, i) => {
    if (k === "ruin") {
      strip[i] += 1;
      notes.push("Ruin: the Tower costs its own side 1 point.");
    }
  });

  /* 5. what carries into the next trick */
  const after = {
    buff: key.map((k) => (k === "blessing" ? 3 : 0)),
    draw: key.map((k, i) => (k === "rise" && w === (i === 0 ? 1 : -1) ? 1 : 0)),
    sight: key.map((k) => k === "sight"),
  };
  return { w, a: { power: power[0], log: log[0] }, b: { power: power[1], log: log[1] }, rule, gain, strip, notes, after };
}

/** One true hint about a face-down card: its element, its strength, or what sort of card it is. */
export function hintFor(c: number): string {
  const f = fighter(c);
  const base = f.base ?? WHEEL_AVERAGE;
  const pick = ri(f.base === null ? 2 : 3);
  if (pick === 0)
    return ["It burns: a card of fire.", "It is wet: a card of water.", "It whistles: a card of air.", "It is heavy: a card of earth."][
      f.el
    ];
  if (pick === 1) {
    return {
      number: "It is a plain number card, Ace to Ten.",
      court: "A face looks out of it: Page, Knight, Queen or King.",
      trump: "It is one of the Major Arcana cards.",
    }[f.kind];
  }
  if (base <= 6) return "It is weak: base power 6 or under.";
  if (base <= 11) return "It is middling: base power 7 to 11.";
  return "It is strong: base power 12 or more.";
}

/**
 * The teller picks the card that does best, on average, against everything
 * she cannot see, with a little noise so she is not a machine. She commits
 * before you choose.
 */
export function tellerChoose(D: Duel, noise = 2.5): number {
  let best = D.her[0];
  let bestValue = -Infinity;
  for (const h of D.her) {
    let total = 0;
    let seen = 0;
    for (let x = 0; x < CARDS.length; x++) {
      if (D.her.includes(x)) continue;
      const r = resolve(h, x, { sa: D.sh, sb: D.sy, buffA: D.buff.her, buffB: D.buff.you, pot: D.pot }, () => WHEEL_AVERAGE);
      total += r.gain[0] - r.strip[0] - (r.gain[1] - r.strip[1]) + r.after.buff[0] / 3 + r.after.draw[0];
      seen++;
    }
    const value = total / seen + rnd() * noise;
    if (value > bestValue) {
      bestValue = value;
      best = h;
    }
  }
  return best;
}

/** The teller lays a card face down. */
export function tellerPlays(D: Duel): void {
  const c = tellerChoose(D);
  D.her.splice(D.her.indexOf(c), 1);
  D.hers = c;
  D.faceUp = !!D.sightNext;
  D.hint = D.noHintNext ? null : hintFor(c);
  D.sightNext = false;
  D.noHintNext = false;
  D.mine = null;
  D.res = null;
}

export function newDuel(): Duel {
  const deck = mix(CARDS.map((_, i) => i));
  const D: Duel = {
    v: DUEL_VERSION,
    deck,
    you: deck.splice(0, HAND_SIZE),
    her: deck.splice(0, HAND_SIZE),
    sy: 0,
    sh: 0,
    pot: 0,
    n: 1,
    over: false,
    buff: { you: 0, her: 0 },
    draw: { you: 0, her: 0 },
    hers: -1,
    hint: null,
    faceUp: false,
    sightNext: false,
    noHintNext: false,
    mine: null,
    res: null,
  };
  tellerPlays(D);
  return D;
}

/** Answer the teller's card with card c from your hand. Returns false if the move is not allowed. */
export function playCard(D: Duel, c: number): boolean {
  if (D.over || D.mine !== null || !D.you.includes(c)) return false;
  D.you.splice(D.you.indexOf(c), 1);
  D.mine = c;
  const r = resolve(c, D.hers, { sa: D.sy, sb: D.sh, buffA: D.buff.you, buffB: D.buff.her, pot: D.pot });
  D.res = r;
  D.sy = Math.max(0, D.sy + r.gain[0] - r.strip[0]);
  D.sh = Math.max(0, D.sh + r.gain[1] - r.strip[1]);
  D.pot = r.w === 0 ? D.pot + TIE_POT : 0;
  D.buff = { you: r.after.buff[0], her: r.after.buff[1] };
  D.draw = { you: r.after.draw[0], her: r.after.draw[1] };
  D.sightNext = r.after.sight[0];
  D.noHintNext = r.after.sight[1];
  const reached = D.sy >= WIN_AT || D.sh >= WIN_AT;
  if ((reached && D.sy !== D.sh) || (!D.you.length && !D.deck.length)) D.over = true;
  return true;
}

/** Both draw and the teller lays her next card. */
export function nextTrick(D: Duel): boolean {
  if (D.over || D.mine === null) return false;
  for (let i = 0; i < 1 + D.draw.you && D.deck.length; i++) D.you.push(D.deck.shift()!);
  for (let i = 0; i < 1 + D.draw.her && D.deck.length; i++) D.her.push(D.deck.shift()!);
  if (!D.her.length) {
    D.over = true;
    return false;
  }
  D.n++;
  tellerPlays(D);
  return true;
}

export const playerWon = (D: Duel): boolean => D.over && D.sy > D.sh;
