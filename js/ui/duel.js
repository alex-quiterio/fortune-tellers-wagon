/** The duel screen: one against the teller. The rules live in core/duel.js. */
import { CARDS } from "../data/cards.js";
import { WIN_AT, PRIZE, newDuel, playCard, nextTrick, playerWon } from "../core/duel.js";
import { state } from "../state.js";
import { $, esc, coins } from "./dom.js";
import { register } from "./router.js";

export function startDuel() {
  state.duel = newDuel();
}

function tellerLine(D, done, w) {
  if (D.over) {
    if (D.sy > D.sh) return "Bah! Take your coins and stop grinning. Three for the bowl.";
    if (D.sy < D.sh) return "The wagon always wins in the end, dear. Again?";
    return "Even, to the last card. The cards refuse to choose between us.";
  }
  if (!done) return `Trick ${D.n}. My card is on the cloth, face down. ${D.hint}`;
  if (w > 0) return "Hm. You have quick hands.";
  if (w < 0) return "Mine. Do not look so surprised.";
  return "Neither of us. Leave it lying there; it sweetens the next one.";
}

function figure(who, card, outcome) {
  let face;
  if (card !== null) face = `<img class="pc" src="${CARDS[card].img}" alt="${esc(CARDS[card].name)}">`;
  else if (who === "You") face = `<div class="pc empty">Play a card from your hand</div>`;
  else face = `<div class="pc cardback" role="img" aria-label="The teller's card, face down"></div>`;
  const caption = card !== null ? CARDS[card].name : who === "You" ? "" : "face down";
  return `<figure class="${outcome}">${face}<figcaption><b>${who}</b>${caption}</figcaption></figure>`;
}

function drawDuel() {
  const D = state.duel;
  const done = D.mine !== null;
  const w = done ? D.res.w : 0;
  $("duelSay").textContent = tellerLine(D, done, w);
  $("duelScore").innerHTML =
    `<li>You <b>${D.sy}</b></li><li>The teller <b>${D.sh}</b></li><li>First to <b>${WIN_AT}</b></li>` +
    `<li>${done && !w ? "Next" : "This"} trick is worth <b>${D.pot}</b></li><li><b>${D.deck.length}</b> cards left in the deck</li>`;
  const mark = (side) => (!done || !w ? "" : w === side ? "won" : "lost");
  $("arena").innerHTML = figure("The teller", done ? D.hers : null, mark(-1)) + figure("You", D.mine, mark(1));

  const why = $("duelWhy");
  why.hidden = !done;
  if (done) {
    const worth = D.worth > 1 ? `, worth ${D.worth}` : "";
    const head = w > 0 ? `The trick is yours${worth}.` : w < 0 ? `The teller takes it${worth}.` : "A tie.";
    why.innerHTML = `<b>${head}</b>${esc(D.res.why)}`;
  }
  $("duelBtns").innerHTML = D.over
    ? `<button type="button" class="btn" data-newduel="1">Duel again</button>`
    : done
      ? `<button type="button" class="btn" data-next="1">Next trick</button>`
      : "";
  $("hand").innerHTML =
    D.you
      .map(
        (c) =>
          `<button type="button" data-play="${c}" ${done ? "disabled" : ""} aria-label="Play ${esc(CARDS[c].name)}"><img src="${CARDS[c].img}" alt=""><span>${CARDS[c].name}</span></button>`,
      )
      .join("") || `<p class="hint">Your hand is empty.</p>`;
}

export function initDuel() {
  register("duel", drawDuel);
  $("p-duel").addEventListener("click", (e) => {
    const t = e.target.closest("button");
    if (!t) return;
    const D = state.duel;
    if (t.dataset.play) {
      if (playCard(D, +t.dataset.play) && playerWon(D)) coins(PRIZE);
    } else if (t.dataset.next) nextTrick(D);
    else if (t.dataset.newduel) startDuel();
    else return;
    drawDuel();
  });
}
