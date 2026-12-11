import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { CARDS, rankOf, isMajor } from "../js/data/cards.js";
import { SPREADS } from "../js/data/spreads.js";
import { DECK_SIZE, newDeck, riffle, overhand, scatter, cutDeck } from "../js/core/deck.js";
import { BEATS, HAND_SIZE, WIN_AT, fighter, fallsFor, resolve, hintFor, tellerChoose, newDuel, playCard, nextTrick } from "../js/core/duel.js";
import { riddleOptions, summaryLines, readingText } from "../js/core/reading.js";

const byName = (name) => {
  const i = CARDS.findIndex((c) => c.name === name);
  assert.notEqual(i, -1, `no card called ${name}`);
  return i;
};
const sameCards = (deck) => deck.map((x) => x.c).sort((a, b) => a - b);
const ALL = Array.from({ length: DECK_SIZE }, (_, i) => i);

test("the deck has 78 distinct cards, each with words and a picture on disk", () => {
  assert.equal(CARDS.length, DECK_SIZE);
  assert.equal(new Set(CARDS.map((c) => c.name)).size, DECK_SIZE);
  for (const c of CARDS) {
    assert.ok(c.riddle && c.up && c.rev, c.name);
    assert.ok(existsSync(fileURLToPath(new URL("../" + c.img, import.meta.url))), c.img);
  }
  assert.equal(rankOf(byName("Ace of Wands")), 1);
  assert.equal(rankOf(byName("King of Pentacles")), 14);
  assert.ok(isMajor(byName("The World")) && !isMajor(byName("Ace of Wands")));
});

test("every shuffle keeps all 78 cards and leaves its input alone", () => {
  const deck = newDeck();
  const before = JSON.stringify(deck);
  for (const move of [riffle, overhand, scatter, (d) => cutDeck(d, 0), (d) => cutDeck(d, 1), (d) => cutDeck(d, 2)]) {
    const out = move(deck);
    assert.deepEqual(sameCards(out), ALL);
    assert.equal(JSON.stringify(deck), before);
  }
});

test("cutting on the left pile changes nothing; another pile comes to the top", () => {
  const deck = newDeck();
  assert.deepEqual(cutDeck(deck, 0), deck);
  const cut = cutDeck(deck, 2);
  assert.ok(deck.indexOf(cut[0]) >= 48);
});

test("spreads: place names are set and only the crossing card shares a spot", () => {
  for (const [key, s] of Object.entries(SPREADS)) {
    const seen = new Set();
    for (const p of s.pos) {
      assert.ok(p[2] && p[3], key);
      if (!p[4]) {
        const spot = p[0] + "," + p[1];
        assert.ok(!seen.has(spot), `${key} overlaps at ${spot}`);
        seen.add(spot);
      }
    }
  }
  assert.equal(SPREADS.celtic.pos.length, 10);
});

const fight = (a, b, ctx, roll) => resolve(byName(a), byName(b), ctx, roll);

test("duel: every card is a well-formed fighter", () => {
  const keys = new Set();
  for (const c of ALL) {
    const f = fighter(c);
    assert.ok(f.el >= 0 && f.el <= 3, f.name);
    assert.ok(f.base === null ? f.key === "spin" : f.base >= 0 && f.base <= 16, f.name);
    assert.ok(fallsFor(f) >= 0);
    if (f.kind === "trump") {
      assert.ok(f.key && f.ability && f.text, f.name);
      assert.ok(!keys.has(f.key), `two trumps share ${f.key}`);
      keys.add(f.key);
    }
  }
  assert.equal(keys.size, 22);
  assert.equal(fighter(byName("Seven of Cups")).key, null);
});

test("duel: the element wheel is a single cycle through all four", () => {
  let el = 0;
  const seen = [];
  for (let i = 0; i < 4; i++) {
    seen.push(el);
    el = BEATS[el];
  }
  assert.equal(el, 0);
  assert.deepEqual(seen.slice().sort(), [0, 1, 2, 3]);
});

test("duel: higher power wins, the favoured element adds 3, the price of the fallen card is scored", () => {
  let r = fight("Nine of Wands", "Two of Wands");
  assert.equal(r.w, 1);
  assert.deepEqual(r.gain, [2, 0]);
  r = fight("Seven of Cups", "Nine of Wands"); // 7 + 3 beats 9
  assert.equal(r.a.power, 10);
  assert.equal(r.w, 1);
  r = fight("Six of Swords", "Six of Wands"); // no bonus either way
  assert.equal(r.w, 0);
  assert.deepEqual(r.gain, [0, 0]);
  assert.deepEqual(fight("Ten of Swords", "The Empress").gain, [0, 4]); // Empress 12 wins: 2 + Harvest 2
  assert.deepEqual(fight("The Sun", "The Empress").gain, [6, 0]); // trump falls for 5, Radiance 1
});

test("duel: the pot from a tie goes to the next winner", () => {
  assert.deepEqual(fight("Nine of Wands", "Two of Wands", { pot: 4 }).gain, [6, 0]);
});

test("duel: Aces and faces fight their own way", () => {
  assert.equal(fight("Ace of Wands", "King of Wands").w, 1); // Giant-killer
  assert.equal(fight("Ace of Wands", "The Tower").w, 1);
  assert.equal(fight("Ace of Wands", "Knight of Wands").w, -1); // 12 is not a giant
  assert.deepEqual(fight("King of Wands", "Page of Wands").gain, [0, 0]); // Slip away
  assert.deepEqual(fight("Knight of Wands", "Two of Wands").gain, [3, 0]); // Charge
  assert.deepEqual(fight("King of Wands", "Queen of Wands").gain, [1, 0]); // Grace
  assert.equal(fight("King of Swords", "The Emperor").w, 1); // 14 v 14, Crown wins the tie
  assert.equal(fight("King of Swords", "King of Wands").w, 0); // two crowns cancel
});

test("duel: the great trumps fight their own way", () => {
  assert.equal(fight("The Fool", "The Tower").w, 1);
  assert.equal(fight("The Fool", "Two of Cups").w, -1);
  assert.equal(fight("The Magician", "King of Wands").a.power, 15); // Sleight: 14 + 1
  assert.equal(fight("The Magician", "King of Pentacles").w, -1); // earth beats air: 17 v 15
  assert.deepEqual(fight("The Sun", "The Emperor").gain, [3, 0]); // Fortress 2 + Radiance 1
  assert.equal(fight("The Lovers", "Queen of Wands").a.power, 16); // Charm
  assert.deepEqual(fight("The Chariot", "Two of Swords").gain, [4, 0]); // Overrun
  assert.equal(fight("Strength", "The Sun").a.power, 16); // Courage
  assert.equal(fight("The Hermit", "Two of Cups", { sa: 3, sb: 9 }).a.power, 15); // Lantern, behind
  assert.equal(fight("The Hermit", "Two of Cups", { sa: 9, sb: 3 }).a.power, 10);
  assert.equal(fight("Wheel of Fortune", "Ten of Cups", {}, () => 16).a.power, 16);
  assert.deepEqual(fight("The Sun", "The Hanged Man").gain, [1, 3]); // Surrender, then Radiance
  const reap = fight("Death", "Two of Wands");
  assert.deepEqual([reap.gain, reap.strip], [[2, 0], [0, 2]]);
  assert.equal(fight("Temperance", "Queen of Cups").b.power, 13); // Measure: no water bonus against her
  assert.deepEqual(fight("The Devil", "The Empress").gain, [10, 0]); // Bargain
  assert.deepEqual(fight("The Sun", "The Devil").gain, [11, 0]);
  assert.deepEqual(fight("The Tower", "Two of Cups").strip, [1, 0]); // Ruin
  assert.deepEqual(fight("The Sun", "The Star").gain, [6, 2]); // Hope
  assert.equal(fight("The Moon", "Ten of Wands").b.power, 1); // Moonlight
  assert.equal(fight("The Moon", "Ace of Wands").w, 1); // the Ace counts 10, the Moon 12 + 3
  assert.equal(fight("The Moon", "Ace of Swords").w, -1); // 10 + 3 for air over water beats 12
  assert.equal(fight("The World", "King of Wands").a.power, 17); // Wholeness
  assert.equal(fight("Judgement", "Two of Cups").after.draw[0], 1); // Rise
  assert.equal(fight("The Hierophant", "The Sun").after.buff[0], 3); // Blessing, even on a loss
  assert.equal(fight("Two of Cups", "Three of Cups", { buffA: 3 }).w, 1);
  assert.deepEqual(fight("The High Priestess", "The Sun").after.sight, [true, false]);
});

test("duel: Blind scales silences the rival and every element bonus", () => {
  assert.equal(fight("Justice", "The Fool").w, 1); // no Wild leap
  assert.deepEqual(fight("Justice", "Page of Cups").gain, [3, 0]); // no Slip away
  assert.equal(fight("Justice", "Ten of Pentacles").b.power, 10); // earth gets nothing against air
  assert.equal(fight("Justice", "Wheel of Fortune").b.power, 11); // the Wheel is held still
});

test("duel: a fight reads the same from either side", () => {
  for (const a of ALL) {
    for (const b of ALL) {
      if (a === b) continue;
      const x = resolve(a, b, { sa: 4, sb: 9, pot: 2 }, () => 9);
      const y = resolve(b, a, { sa: 9, sb: 4, pot: 2 }, () => 9);
      assert.equal(x.w + y.w, 0, `${a} v ${b}`);
      assert.deepEqual(x.gain, y.gain.slice().reverse(), `${a} v ${b}`);
      assert.deepEqual(x.strip, y.strip.slice().reverse(), `${a} v ${b}`);
      assert.equal(x.a.power, y.b.power);
    }
  }
});

test("duel: the teller's hint is always true", () => {
  const element = ["fire", "water", "air", "earth"];
  for (const c of ALL) {
    const f = fighter(c);
    for (let k = 0; k < 30; k++) {
      const hint = hintFor(c);
      const el = element.findIndex((e) => hint.includes("of " + e));
      if (el >= 0) assert.equal(el, f.el, hint);
      else if (hint.includes("number card")) assert.equal(f.kind, "number");
      else if (hint.includes("face looks")) assert.equal(f.kind, "court");
      else if (hint.includes("great trumps")) assert.equal(f.kind, "trump");
      else if (hint.includes("6 or under")) assert.ok(f.base <= 6);
      else if (hint.includes("7 to 11")) assert.ok(f.base >= 7 && f.base <= 11);
      else if (hint.includes("12 or more")) assert.ok(f.base >= 12);
      else assert.fail(hint);
    }
  }
});

test("duel: a whole game deals fairly, keeps scores at zero or above, and ends", () => {
  let tellerWins = 0;
  for (let game = 0; game < 200; game++) {
    const D = newDuel();
    assert.equal(D.you.length, HAND_SIZE);
    assert.equal(D.her.length, HAND_SIZE - 1);
    let guard = 0;
    while (!D.over) {
      assert.ok(++guard < 100);
      assert.equal(playCard(D, -1), false);
      assert.equal(playCard(D, D.you[0]), true);
      assert.ok(D.sy >= 0 && D.sh >= 0);
      assert.equal(new Set([...D.you, ...D.her, ...D.deck]).size, D.you.length + D.her.length + D.deck.length);
      if (!D.over) {
        assert.equal(playCard(D, D.you[0]), false, "one card per trick");
        nextTrick(D);
      }
    }
    assert.ok(D.sy >= WIN_AT || D.sh >= WIN_AT || D.deck.length === 0);
    assert.equal(nextTrick(D), false);
    if (D.sh > D.sy) tellerWins++;
  }
  assert.ok(tellerWins > 100, `the teller should beat a player who plays blind, won ${tellerWins} of 200`);
});

test("duel: the teller plays a card from her own hand", () => {
  const D = newDuel();
  const before = [...D.her, D.hers];
  assert.ok(before.includes(tellerChoose({ ...D, her: before })));
});

test("riddle options hold the right card and three different choices", () => {
  for (const c of ALL) {
    const opts = riddleOptions(c);
    assert.equal(new Set(opts).size, 3);
    assert.ok(opts.includes(c));
  }
});

test("the closing names the last card, and the copied text lists every place", () => {
  const picks = [{ c: byName("The Sun"), r: false }, { c: byName("Death"), r: false }, { c: byName("The Star"), r: true }];
  const lines = summaryLines("road", picks);
  assert.match(lines[0], /3 of your 3 cards/);
  assert.match(lines.at(-1), /The Star reversed.*Ahead/);
  const text = readingText("road", picks, "");
  assert.match(text, /an open question/);
  assert.equal(text.split("\n").filter((l) => /^\d\. /.test(l)).length, 3);
  assert.match(summaryLines("candle", [picks[0]])[0], /^Carry The Sun/);
});
