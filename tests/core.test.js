import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { CARDS, rankOf, isMajor } from "../js/data/cards.js";
import { SPREADS } from "../js/data/spreads.js";
import { DECK_SIZE, newDeck, riffle, overhand, scatter, cutDeck } from "../js/core/deck.js";
import { BEATS, HAND_SIZE, WIN_AT, clash, hintFor, newDuel, playCard, nextTrick } from "../js/core/duel.js";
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

test("duel: suit cards compare by rank, with 4 for the favoured element", () => {
  assert.equal(clash(byName("King of Wands"), byName("Ace of Wands")).w, 1);
  assert.equal(clash(byName("Six of Cups"), byName("Nine of Wands")).w, 1); // 6 + 4 beats 9
  assert.equal(clash(byName("Nine of Wands"), byName("Six of Cups")).w, -1);
  assert.equal(clash(byName("Three of Pentacles"), byName("Seven of Swords")).w, 0); // 3 + 4 ties 7
  assert.equal(clash(byName("Five of Swords"), byName("Five of Wands")).w, 0); // no bonus either way
});

test("duel: the element wheel is a single cycle through all four suits", () => {
  let suit = 0;
  const seen = [];
  for (let i = 0; i < 4; i++) {
    seen.push(suit);
    suit = BEATS[suit];
  }
  assert.equal(suit, 0);
  assert.deepEqual(seen.slice().sort(), [0, 1, 2, 3]);
});

test("duel: trumps beat suits, the higher trump wins, and the Fool is upside down", () => {
  const fool = byName("The Fool");
  assert.equal(clash(byName("The Hierophant"), byName("King of Pentacles")).w, 1);
  assert.equal(clash(byName("Ace of Cups"), byName("The Magician")).w, -1);
  assert.equal(clash(byName("The World"), byName("The Tower")).w, 1);
  assert.equal(clash(fool, byName("The World")).w, 1);
  assert.equal(clash(byName("The World"), fool).w, -1);
  assert.equal(clash(fool, byName("Ace of Wands")).w, -1);
  assert.equal(clash(byName("Ace of Wands"), fool).w, 1);
});

test("duel: clash is symmetric for every pair of cards", () => {
  for (const a of ALL) for (const b of ALL) if (a !== b) assert.equal(clash(a, b).w + clash(b, a).w, 0, `${a} v ${b}`);
});

test("duel: the teller's hint is always true", () => {
  const suitWord = ["Wand", "Cup", "Sword", "Pentacle"];
  for (const c of ALL) {
    for (let k = 0; k < 20; k++) {
      const hint = hintFor(c);
      if (isMajor(c)) {
        assert.match(hint, /trumps|no suit/);
        continue;
      }
      const r = rankOf(c);
      const named = suitWord.findIndex((w) => hint.includes(w + "."));
      if (named >= 0) assert.equal(named, CARDS[c].suit);
      else if (hint.includes("five or under")) assert.ok(r <= 5);
      else if (hint.includes("six to ten")) assert.ok(r >= 6 && r <= 10);
      else assert.ok(r >= 11, hint);
    }
  }
});

test("duel: a whole game deals fairly, never loses a card, and ends with a winner", () => {
  for (let game = 0; game < 200; game++) {
    const D = newDuel();
    assert.equal(D.you.length, HAND_SIZE);
    assert.equal(D.her.length, HAND_SIZE - 1);
    let guard = 0;
    while (!D.over) {
      assert.ok(++guard < 100);
      assert.equal(playCard(D, -1), false);
      assert.equal(playCard(D, D.you[0]), true);
      assert.equal(playCard(D, D.you[0]), false, "one card per trick");
      if (!D.over) assert.equal(nextTrick(D), true);
    }
    assert.ok(D.sy >= WIN_AT || D.sh >= WIN_AT || D.deck.length === 0);
    assert.equal(nextTrick(D), false);
  }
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
