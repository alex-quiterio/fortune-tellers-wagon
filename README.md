# The Fortune-teller's Wagon

A tarot game for the browser, set at a fortune-teller's caravan table: velvet cloth, brass, a striped awning and one candle. It uses all 78 cards of the Rider–Waite–Smith deck.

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

A trick-taking game, one against the computer.

- You and the teller each hold five cards. She lays one face down and gives one true hint: its suit, or how big it is. You answer with a card, and both are turned.
- Between two suit cards the higher number wins. Ace counts 1, Page 11, Knight 12, Queen 13, King 14.
- The elements add 4 to the favoured card: Cups beat Wands, Wands beat Pentacles, Pentacles beat Swords, Swords beat Cups.
- A great trump beats any suit card. Between two trumps the higher number wins.
- The Fool beats every other trump and loses to every suit card.
- A tie leaves the trick on the table, so the next one is worth one more.
- First to five wins. Beating the teller pays three coins into the bowl.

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
    duel.js           trick rules, the teller's hints and her play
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
