# The Fortune-teller's Wagon

A tarot game for the browser, set at a fortune-teller's caravan table: velvet cloth, brass, a striped awning and one candle. It uses all 78 cards of the Rider–Waite–Smith deck.

**Play it:** https://alex-quiterio.github.io/fortune-tellers-wagon/ (add `#duel` to open the duel directly)

![The opening screen: set an intention and choose an arrangement](docs/screenshot.png)

## Two ways to play

### A reading

1. **Intention.** Write a question, a wish or one word, then choose an arrangement.
2. **Shuffle.** Riffle, overhand, scatter the cards on the cloth, or cut in three and pick a pile. Each move really reorders the deck, and scattering turns some cards upside down.
3. **Choose.** The deck is fanned face down. Draw your own cards, or let the wagon pick the rest.
4. **Unfold.** Every card hides behind a riddle that describes its picture. Name the card from three options and a coin drops in the brass bowl, or just turn it over. Each card is read upright or reversed for its place in the spread, and the teller closes with a word on the whole.

| Arrangement | Cards | For |
| --- | --- | --- |
| The Candle | 1 | A quick answer, or the shape of the day |
| The Road | 3 | Behind you, where you stand, ahead |
| The Crossroads | 5 | A choice between two paths |
| The Horseshoe | 7 | A full telling of one matter |
| The Celtic Cross | 10 | A question with roots |

### A duel with the teller

A card fight, one against the computer, first to 21 points.

Every card is a fighter with three things printed on it: a **power**, an **element**, and a **price on its head**, which is what the other side scores when it falls.

- The teller lays a card face down and gives one true hint: its element, its strength, or what sort of card it is. You answer from a hand of five, both are turned, and the higher power wins.
- Water beats fire, fire beats earth, earth beats air, air beats water. The favoured card fights with 3 more. Wands are fire, Cups water, Swords air, Pentacles earth, and every great trump has an element too.
- The winner scores the price of the fallen card: 2 for a number card, 3 for a face, 5 for a great trump.
- A tie leaves 2 points on the cloth for whoever wins next.
- Beating the teller pays three coins into the bowl.

Aces, faces and all 22 trumps fight in their own way:

| Card | Power | Ability |
| --- | --- | --- |
| Ace | 1 | **Giant-killer.** Beats any card with a base power of 13 or more |
| Page | 11 | **Slip away.** Falls for nothing |
| Knight | 12 | **Charge.** A win scores 1 more |
| Queen | 13 | **Grace.** If she falls, the winner scores only 1 |
| King | 14 | **Crown.** Wins ties |
| The Fool | 0 | **Wild leap.** Beats every great trump, loses to every suit card |
| The Magician | 11 | **Sleight.** Against a suit card he wears its power, plus 1 |
| The High Priestess | 10 | **Second sight.** The teller's next card lies face up (played by her: no hint next time) |
| The Empress | 12 | **Harvest.** A win scores 2 more |
| The Emperor | 14 | **Fortress.** If he falls, the winner scores only 2 |
| The Hierophant | 11 | **Blessing.** The next card from the same hand fights with 3 more |
| The Lovers | 10 | **Charm.** 6 more against a face card |
| The Chariot | 13 | **Overrun.** A win by 4 or more scores 2 more |
| Strength | 11 | **Courage.** 5 more against any card with a higher base power |
| The Hermit | 10 | **Lantern.** 5 more while his side is behind |
| Wheel of Fortune | 6–16 | **Spin.** Its power is rolled as it turns |
| Justice | 12 | **Blind scales.** The rival's ability does not count, and nobody gets an element bonus |
| The Hanged Man | 8 | **Surrender.** If he falls, his own side scores 3 and the winner nothing |
| Death | 14 | **Reap.** A win also strips 2 points from the rival |
| Temperance | 12 | **Measure.** Wins ties, and no element bonus works against her |
| The Devil | 13 | **Bargain.** A win scores double, and he falls for double |
| The Tower | 16 | **Ruin.** The strongest card, but playing it costs 1 point |
| The Star | 11 | **Hope.** If she falls, her side still scores 2 |
| The Moon | 12 | **Moonlight.** Rival number cards count backwards |
| The Sun | 15 | **Radiance.** A win scores 1 more |
| Judgement | 13 | **Rise.** On a win, draw an extra card |
| The World | 14 | **Wholeness.** 3 more against every suit card, and no element bonus works against her |

After each trick the table shows how each card's power added up and who scored what. The teller chooses her card by weighing it against everything she cannot see, and she commits before you play.

## Run it

The game is plain HTML, CSS and JavaScript modules. There is no build step, but modules need a web server:

```sh
npm start        # serves the folder at http://localhost:4173
```

To work on it:

```sh
npm install      # ESLint only
npm test         # unit tests, Node's built-in runner
npm run lint
```

Both checks run in GitHub Actions on every push and pull request.

## How the code is laid out

```
index.html            markup for the five screens
css/styles.css        the whole look, driven by tokens in :root
cards/                78 card images
js/
  main.js             entry point: boot, mode switch, restart
  state.js            the one game state (plain JSON)
  data/
    cards.js          names, riddles and meanings of the 78 cards
    spreads.js        the five arrangements and their places
  core/               rules, no DOM, covered by tests
    random.js         random source and Fisher–Yates
    deck.js           the four shuffles, each a pure function
    duel.js           fighters, abilities, scoring, the teller's play
    reading.js        riddle options, closing summary, copied text
  ui/                 one module per screen
    router.js         shows the section for the current phase
    reading.js        intention, shuffle, choose, unfold
    duel.js           the duel table
    dom.js            small DOM helpers and the coin bowl
    motes.js          candle dust on a canvas
tests/core.test.js    tests for data and core
```

Two rules keep it tidy: `core/` never touches the page, and `ui/` never decides a rule. A screen registers its draw function with the router, changes the state, and asks for a render.

The coin count is kept in the browser's local storage. Nothing else is stored, and nothing is sent anywhere.

## Credits

Card art is the Rider–Waite–Smith deck, drawn by Pamela Colman Smith in 1909 and in the public domain, taken from Wikimedia Commons. Type is Berkshire Swash and IM Fell English from Google Fonts.

For play and reflection. The cards advise; you decide.
