/** The duel screen: one against the teller. The rules live in core/duel.js. */
import { CARDS } from "../data/cards.js";
import { DUEL_VERSION, WIN_AT, PRIZE, ELEMENTS, fighter, fallsFor, newDuel, playCard, nextTrick, playerWon } from "../core/duel.js";
import { state } from "../state.js";
import { $, esc, coins } from "./dom.js";
import { register } from "./router.js";

export function startDuel() {
  state.duel = newDuel();
}

/** True when a saved duel comes from this version of the rules. */
export const duelIsCurrent = (D) => !!D && D.v === DUEL_VERSION;

function tellerLine(D, done, w) {
  if (D.over) {
    if (D.sy > D.sh) return "Bah! Take your coins and stop grinning. Three for the bowl.";
    if (D.sy < D.sh) return "The wagon always wins in the end, dear. Again?";
    return "Even, to the last card. The cards refuse to choose between us.";
  }
  if (!done) {
    if (D.faceUp) return `Trick ${D.n}. The Priestess has shown you my card. Enjoy it while it lasts.`;
    if (!D.hint) return `Trick ${D.n}. My card is on the cloth, and the Priestess keeps it veiled. No hint this time.`;
    return `Trick ${D.n}. My card is on the cloth, face down. ${D.hint}`;
  }
  if (w > 0) return "Hm. You have quick hands.";
  if (w < 0) return "Mine. Do not look so surprised.";
  return "Neither of us. Leave the points lying there; they sweeten the next one.";
}

const powerOf = (f) => (f.base === null ? "?" : f.base);
const elementChip = (f) => `<span class="el el-${f.el}">${ELEMENTS[f.el]}</span>`;
const abilityLine = (f) => (f.key ? `<span class="ab"><b>${f.ability}.</b> ${f.text}</span>` : `<span class="ab plain">No ability. It fights on power and element alone.</span>`);

/** A card's stats, as shown in the hand and under a face-up card. */
function plate(f) {
  return `<span class="nm">${f.name}</span><span class="tags">${elementChip(f)}<span class="price">falls for ${fallsFor(f)}</span></span>${abilityLine(f)}`;
}

function meter(who, score, lead) {
  const pct = Math.min(100, Math.round((score / WIN_AT) * 100));
  return `<div class="meter${lead ? " lead" : ""}"><span>${who}</span><b>${score}<small> / ${WIN_AT}</small></b><i><i style="width:${pct}%"></i></i></div>`;
}

/** One side of the table after the cards are turned: the card and how its power added up. */
function sheet(who, c, side, outcome) {
  const f = fighter(c);
  return `<figure class="${outcome}"><div class="pic"><img class="pc" src="${CARDS[c].img}" alt="${esc(f.name)}"><span class="pw">${side.power}</span></div>
    <figcaption><b>${who}</b><span class="nm">${f.name}</span><span class="tags">${elementChip(f)}</span>${f.key ? abilityLine(f) : ""}<ol class="build">${side.log.map((l) => `<li>${esc(l)}</li>`).join("")}<li class="sum">Fights at ${side.power}</li></ol></figcaption></figure>`;
}

function arena(D, done) {
  if (done) {
    const w = D.res.w;
    const mark = (side) => (w === 0 ? "" : w === side ? "won" : "lost");
    return sheet("The teller", D.hers, D.res.b, mark(-1)) + `<span class="vs" aria-hidden="true">vs</span>` + sheet("You", D.mine, D.res.a, mark(1));
  }
  const hers = D.faceUp
    ? `<figure><div class="pic"><img class="pc" src="${CARDS[D.hers].img}" alt="${esc(fighter(D.hers).name)}"><span class="pw">${powerOf(fighter(D.hers))}</span></div><figcaption><b>The teller</b>${plate(fighter(D.hers))}</figcaption></figure>`
    : `<figure><div class="pic"><div class="pc cardback" role="img" aria-label="The teller's card, face down"></div></div><figcaption><b>The teller</b>face down</figcaption></figure>`;
  return `${hers}<span class="vs" aria-hidden="true">vs</span><figure><div class="pic"><div class="pc empty">Play a card from your hand</div></div><figcaption><b>You</b></figcaption></figure>`;
}

function verdict(D) {
  const r = D.res;
  const net = [r.gain[0] - r.strip[0], r.gain[1] - r.strip[1]];
  const pts = (n) => `${n > 0 ? "+" : ""}${n}`;
  const head = r.w > 0 ? "The trick is yours." : r.w < 0 ? "The teller takes it." : "A tie.";
  return `<b>${head}</b><span class="tally2"><span>You <b>${pts(net[0])}</b></span><span>The teller <b>${pts(net[1])}</b></span></span>
    <ul>${[r.rule, ...r.notes].filter(Boolean).map((n) => `<li>${esc(n)}</li>`).join("")}</ul>`;
}

function chips(D, done) {
  const out = [];
  if (D.pot) out.push(`<li><b>${D.pot}</b> on the cloth from a tie</li>`);
  if (D.buff.you) out.push(`<li>Blessing: your next card fights with <b>+${D.buff.you}</b></li>`);
  if (D.buff.her) out.push(`<li>Blessing: her ${done ? "next" : "face-down"} card fights with <b>+${D.buff.her}</b></li>`);
  if (done && D.draw.you) out.push(`<li>Rise: you draw an extra card</li>`);
  if (done && D.sightNext) out.push(`<li>Second sight: her next card lies face up</li>`);
  out.push(`<li><b>${D.deck.length}</b> cards left in the deck</li>`);
  return out.join("");
}

function drawDuel() {
  const D = state.duel;
  const done = D.mine !== null;
  $("duelSay").textContent = tellerLine(D, done, done ? D.res.w : 0);
  $("duelScore").innerHTML = meter("You", D.sy, D.sy > D.sh) + meter("The teller", D.sh, D.sh > D.sy);
  $("duelChips").innerHTML = chips(D, done);
  $("arena").innerHTML = arena(D, done);
  $("arena").classList.toggle("turned", done);

  const why = $("duelWhy");
  why.hidden = !done;
  if (done) why.innerHTML = verdict(D);
  $("duelBtns").innerHTML = D.over
    ? `<button type="button" class="btn" data-newduel="1">Duel again</button>`
    : done
      ? `<button type="button" class="btn" data-next="1">Next trick</button>`
      : "";
  $("hand").innerHTML =
    D.you
      .map((c) => {
        const f = fighter(c);
        return `<button type="button" data-play="${c}" ${done ? "disabled" : ""} aria-label="Play ${esc(f.name)}, power ${powerOf(f)}">
          <span class="pic"><img src="${CARDS[c].img}" alt=""><span class="pw">${powerOf(f)}</span></span>${plate(f)}</button>`;
      })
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
