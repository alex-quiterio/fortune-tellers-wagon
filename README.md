# The Fortune-teller's Wagon

A tarot game for the browser, set at a fortune-teller's caravan table under a night sky: midnight indigo, fine gold lines, moon phases and papyrus scrolls. It uses all 78 cards of the Rider–Waite–Smith deck.

**Play it:** https://alex-quiterio.github.io/fortune-tellers-wagon/ (add `#duel` to open the duel directly)

![The opening screen: set an intention and choose an arrangement](docs/screenshot.png)

## Two ways to play

### A reading

1. **Intention.** Write a question, a wish or one word, then choose an arrangement.
2. **Shuffle.** Riffle, overhand, scatter the cards on the cloth, or cut in three and pick a pile. Each move really reorders the deck, and scattering turns some cards upside down.
3. **Choose.** The deck is fanned face down. Draw your own cards, or let the wagon pick the rest.
4. **Unfold.** Every card hides behind a riddle that describes its picture. Name the card from three options and a coin drops in the brass bowl, or just turn it over. Each card is read upright or reversed for its place in the spread, and the teller closes with a word on the whole.

Every turned card opens a deeper note: what its number means and how it reduces, its place in the stars, its light and shadow sides, the symbols in the picture, and one question to sit with.

When the last card is turned the teller counts **the numbers**:

- **Quintessence.** The card numbers are added and reduced to a Major Arcana card, the card standing behind the whole reading. Faces count nothing, and 22 is the Fool.
- **Repeats.** Two Fives or three Kings on the cloth mean something of their own.
- **Your question.** Its letters are added the Pythagorean way (A is 1, I is 9, J is 1 again).
- **Your birth date**, if you give it: life path, with 11, 22 and 33 kept whole, and your birth cards. It stays in the page and is not stored.

The five arrangements:

| Arrangement      | Cards | For                                     |
| ---------------- | ----- | --------------------------------------- |
| The Candle       | 1     | A quick answer, or the shape of the day |
| The Road         | 3     | Behind you, where you stand, ahead      |
| The Crossroads   | 5     | A choice between two paths              |
| The Horseshoe    | 7     | A full telling of one matter            |
| The Celtic Cross | 10    | A question with roots                   |

### A duel with the teller

A card fight, one against the computer, first to 21 points.

Every card is a fighter with three things printed on it: a **power**, an **element**, and a **price on its head**, which is what the other side scores when it falls.

- The teller lays a card face down and gives one true hint: its element, its strength, or what sort of card it is. You answer from a hand of five, both are turned, and the higher power wins.
- Water beats fire, fire beats earth, earth beats air, air beats water. The favoured card fights with 3 more. Wands are fire, Cups water, Swords air, Pentacles earth, and every Major Arcana card has an element too.
- The winner scores the price of the fallen card: 2 for a number card, 3 for a face, 5 for a Major Arcana card.
- A tie leaves 2 points on the cloth for whoever wins next.
- Beating the teller pays three coins into the bowl.

Aces, faces and all 22 Major Arcana cards fight in their own way:

| Card               | Power | Ability                                                                                  |
| ------------------ | ----- | ---------------------------------------------------------------------------------------- |
| Ace                | 1     | **Giant-killer.** Beats any card with a base power of 13 or more                         |
| Page               | 11    | **Slip away.** Falls for nothing                                                         |
| Knight             | 12    | **Charge.** A win scores 1 more                                                          |
| Queen              | 13    | **Grace.** If she falls, the winner scores only 1                                        |
| King               | 14    | **Crown.** Wins ties                                                                     |
| The Fool           | 0     | **Wild leap.** Beats every Major Arcana card, loses to every suit card                   |
| The Magician       | 11    | **Sleight.** Against a suit card he wears its power, plus 1                              |
| The High Priestess | 10    | **Second sight.** The teller's next card lies face up (played by her: no hint next time) |
| The Empress        | 12    | **Harvest.** A win scores 2 more                                                         |
| The Emperor        | 14    | **Fortress.** If he falls, the winner scores only 2                                      |
| The Hierophant     | 11    | **Blessing.** The next card from the same hand fights with 3 more                        |
| The Lovers         | 10    | **Charm.** 6 more against a face card                                                    |
| The Chariot        | 13    | **Overrun.** A win by 4 or more scores 2 more                                            |
| Strength           | 11    | **Courage.** 5 more against any card with a higher base power                            |
| The Hermit         | 10    | **Lantern.** 5 more while his side is behind                                             |
| Wheel of Fortune   | 6–16  | **Spin.** Its power is rolled as it turns                                                |
| Justice            | 12    | **Blind scales.** The rival's ability does not count, and nobody gets an element bonus   |
| The Hanged Man     | 8     | **Surrender.** If he falls, his own side scores 3 and the winner nothing                 |
| Death              | 14    | **Reap.** A win also strips 2 points from the rival                                      |
| Temperance         | 12    | **Measure.** Wins ties, and no element bonus works against her                           |
| The Devil          | 13    | **Bargain.** A win scores double, and he falls for double                                |
| The Tower          | 16    | **Ruin.** The strongest card, but playing it costs 1 point                               |
| The Star           | 11    | **Hope.** If she falls, her side still scores 2                                          |
| The Moon           | 12    | **Moonlight.** Rival number cards count backwards                                        |
| The Sun            | 15    | **Radiance.** A win scores 1 more                                                        |
| Judgement          | 13    | **Rise.** On a win, draw an extra card                                                   |
| The World          | 14    | **Wholeness.** 3 more against every suit card, and no element bonus works against her    |

After each trick the table shows how each card's power added up and who scored what. The teller chooses her card by weighing it against everything she cannot see, and she commits before you play.

## Use it without internet

Open the site once while online. It stores all of its files (about 12 MB: the code, the fonts and the 78 card pictures) on the device, and says "Packed" at the bottom of the page when that is done. From then on it opens with no connection.

To get it as an app with its own icon, press **Install the app** at the bottom of the page (Chrome, Edge, Android). On an iPhone or iPad use Share, then "Add to Home Screen"; in Safari on a Mac use File, then "Add to Dock".

How it works: `public/sw.js` is a service worker that serves stored files first. `scripts/precache.js` runs at the end of the build and writes the file list and a content hash into `dist/sw.js`, so every deploy replaces the stored copy on the next visit. The font (IM Fell English, SIL Open Font License) is in `public/fonts/`.

## Card of the day

The first screen has a **Card of the day** panel: one tap draws one card, upright or reversed, with its meaning and a question to carry. It stays the same until the date changes (kept in this browser only), and links to its page in the card book.

## Share a reading as a picture

When every card is turned, **Share as a picture** under the teller's last word draws the question, the spread, the places and the closing words onto one image. On a phone it opens the share sheet; elsewhere it saves a PNG. Nothing is uploaded: the picture is drawn in the browser (`src/ui/share.ts`).

## The card book

A third tab lists all 78 cards face up. Search by name or by a word such as "hope", or filter by Major Arcana cards or suit. Each card shows its riddle, upright and reversed meanings, number, stars, symbols and its duel stats. `#book` in the address opens it directly.

## Run it

The game is written in TypeScript and compiled with `tsc`. There is no bundler.

```sh
npm install
npm start        # builds into dist/ and serves it at http://localhost:4173
```

To work on it:

```sh
npm run check         # format check, lint, type-check and tests, as CI runs them
npm run format        # Prettier
npm run lint          # ESLint, including the layer rules below
npm run typecheck
npm test              # Node's built-in runner, straight from the .ts files (Node 22.18 or newer)
npm run watch         # recompile on save
```

GitHub Actions runs the checks on every push and pull request, and builds and deploys the site to GitHub Pages from `main`.

## How the code is laid out

```
public/               served as it is
  index.html          markup for the five screens
  css/styles.css      the whole look, driven by tokens in :root
  cards/              78 card images
  icon.svg, icons/    app icon
src/
  types.ts            shared kernel: the shapes every layer speaks in
  data/               domain knowledge
    cards.ts          names, riddles and meanings of the 78 cards
    spreads.ts        the five arrangements and their places
    lore.ts           number meanings, astrology, symbols, questions
  core/               domain rules: pure, no browser, covered by tests
    random.ts         random source and Fisher–Yates
    deck.ts           the four shuffles
    duel.ts           fighters, abilities, scoring, the teller's play
    reading.ts        riddle options, closing summary, copied text
    numerology.ts     reductions, quintessence, life path, card lore
  state.ts            application state: one plain JSON object
  ui/                 presentation: one module per screen
    router.ts         shows the section for the current phase
    reading.ts        intention, shuffle, choose, unfold
    duel.ts           the duel table
    dom.ts            small DOM helpers and the coin bowl
    motes.ts          candle dust on a canvas
  main.ts             composition root: boot, mode switch, restart
tests/core.test.ts    tests for data and core
```

### Layer rules

The folders are layers, and ESLint enforces the direction of the imports (`eslint.config.js`):

| Layer      | May import              | Browser APIs |
| ---------- | ----------------------- | ------------ |
| `types.ts` | nothing                 | no           |
| `data/`    | `types`                 | no           |
| `core/`    | `types`, `data`         | no           |
| `state.ts` | `types`, `data`, `core` | no           |
| `ui/`      | everything but `main`   | yes          |
| `main.ts`  | everything              | yes          |

So the domain never touches the page, and a screen never decides a rule: it registers its draw function with the router, calls into `core/`, changes the state and asks for a render.

The coin count is kept in the browser's local storage. Nothing else is stored, and nothing is sent anywhere.

## Credits

Card art is the Rider–Waite–Smith deck, drawn by Pamela Colman Smith in 1909 and in the public domain, taken from Wikimedia Commons. Type is IM Fell English (SIL Open Font License), served from the repo.

For play and reflection. The cards advise; you decide.
