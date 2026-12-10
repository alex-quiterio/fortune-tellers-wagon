/** The reading: intention, shuffle, choose, unfold. */
import { CARDS } from "../data/cards.js";
import { SPREADS, CX, CY, RATIO } from "../data/spreads.js";
import { rnd, ri } from "../core/random.js";
import { DECK_SIZE, riffle, overhand, scatter, cutDeck } from "../core/deck.js";
import { riddleOptions, summaryLines, readingText } from "../core/reading.js";
import { state, reset, freshReading } from "../state.js";
import { $, esc, calm, anim, coins } from "./dom.js";
import { register, render, go } from "./router.js";

const spread = () => SPREADS[state.spread];
const extent = (pos) => [Math.max(...pos.map((p) => p[0])), Math.max(...pos.map((p) => p[1]))];

/* ---------- 1. intention ---------- */
function drawIntent() {
  $("intention").value = state.intention;
  $("spreads").innerHTML = Object.entries(SPREADS)
    .map(([key, s]) => {
      const [mx, my] = extent(s.pos);
      const u = Math.min(90 / (mx * CX + 1), 66 / (my * CY + RATIO));
      const dots = s.pos
        .map((p) =>
          p[4]
            ? `<i style="left:${p[0] * CX * u - ((RATIO - 1) * u) / 2}px;top:${p[1] * CY * u + ((RATIO - 1) * u) / 2}px;width:${RATIO * u}px;height:${u}px"></i>`
            : `<i style="left:${p[0] * CX * u}px;top:${p[1] * CY * u}px;width:${u}px;height:${RATIO * u}px"></i>`,
        )
        .join("");
      return `<label><input type="radio" name="spread" id="sp-${key}" value="${key}" ${key === state.spread ? "checked" : ""}>
      <span class="mini" aria-hidden="true">${dots}</span><span class="nm">${s.name}</span>
      <span class="ct">${s.pos.length} ${s.pos.length > 1 ? "cards" : "card"}</span><span class="bl">${s.blurb}</span></label>`;
    })
    .join("");
}

/* ---------- 2. shuffle ---------- */
const STACK = 16; /* card backs drawn for the deck */
const SAYS = {
  riffle: ["Hear that? Like a pigeon taking off.", "Good. The halves are getting to know each other."],
  overhand: ["Slow hands. My grandmother shuffled like that.", "Drop them like you are sowing seed."],
  scatter: ["Ha! Make a mess of them. Some will turn on their heads.", "Stir the pot, stir the pot."],
  cut: ["The pile you chose was already choosing you.", "A good cut. The top card just changed its mind."],
};
let busy = false;

function drawShuffle() {
  const deck = $("deck");
  if (!deck.children.length) {
    for (let i = 0; i < STACK; i++) {
      const c = document.createElement("div");
      c.className = "cardback";
      c.style.left = -i * 0.7 + "px";
      c.style.top = -i * 0.9 + "px";
      deck.appendChild(c);
    }
  }
  $("holding").textContent = state.intention ? `You are holding: “${state.intention}”` : "You are holding an open question.";
  tally();
}

function tally(say) {
  const n = state.shuffles;
  $("tally").textContent = n ? `Shuffled ${n} ${n === 1 ? "time" : "times"}.` : "";
  $("toPick").disabled = !n;
  $("pickHint").hidden = !!n;
  if (say) $("shuffleSay").textContent = say;
}

const MOVES = {
  riffle: {
    apply: riffle,
    show: (cards) =>
      cards.map((c, i) => {
        const s = i % 2 ? 1 : -1;
        const out = `translateX(${s * 70}%) rotate(${s * 9}deg)`;
        return anim(c, [{ transform: "none" }, { transform: out, offset: 0.35 }, { transform: out, offset: 0.35 + i * 0.025 }, { transform: "none" }], { duration: 1100 });
      }),
  },
  overhand: {
    apply: overhand,
    show: (cards) =>
      cards.map((c, i) =>
        anim(c, [{ transform: "none" }, { transform: "translateY(-105%) rotate(-4deg)" }, { transform: "none" }], { duration: 520, delay: (STACK - 1 - i) * 55 }),
      ),
  },
  scatter: {
    apply: scatter,
    show: (cards) =>
      cards.map((c) => {
        const t = `translate(${(rnd() * 260 - 130).toFixed(0)}%,${(rnd() * 70 - 35).toFixed(0)}%) rotate(${(rnd() * 360).toFixed(0)}deg)`;
        return anim(c, [{ transform: "none" }, { transform: t, offset: 0.3 }, { transform: t, offset: 0.65 }, { transform: "none" }], { duration: 1500 });
      }),
  },
};

async function shuffle(kind) {
  if (busy) return;
  busy = true;
  state.deck = MOVES[kind].apply(state.deck);
  await Promise.all(MOVES[kind].show([...$("deck").children]));
  state.shuffles++;
  busy = false;
  tally(SAYS[kind][ri(2)]);
}

/* the top cards of the stack are the last children */
const pileOf = (i) => (i < 5 ? 2 : i < 11 ? 1 : 0);

function startCut() {
  if (busy) return;
  busy = true;
  [...$("deck").children].forEach((c, i) => {
    c.style.transition = calm ? "none" : "transform .5s";
    c.style.transform = `translateX(${(pileOf(i) - 1) * 112}%)`;
    c.dataset.pile = pileOf(i);
  });
  $("deck").classList.add("cutting");
  $("shuffleBtns").hidden = true;
  $("cutBtns").hidden = false;
  $("shuffleSay").textContent = "Three piles. One of them is warmer than the others.";
}

function endCut(pile) {
  state.deck = cutDeck(state.deck, pile);
  [...$("deck").children].forEach((c) => {
    c.style.transform = "none";
  });
  $("deck").classList.remove("cutting");
  $("shuffleBtns").hidden = false;
  $("cutBtns").hidden = true;
  state.shuffles++;
  busy = false;
  tally(SAYS.cut[ri(2)]);
}

/* ---------- 3. choose ---------- */
function drawPick() {
  const pos = spread().pos;
  const n = pos.length;
  const k = state.picks.length;
  $("slots").innerHTML = pos.map((p, i) => `<li class="${i < k ? "got" : i === k ? "next" : ""}">${i + 1}. ${p[2]}</li>`).join("");
  $("pickSay").textContent =
    k >= n
      ? "There. The cards are chosen."
      : k
        ? `${n - k} more. This one is for “${pos[k][2]}”.`
        : `Do not think. Let your hand go where it is warm. Draw ${n === 1 ? "one card" : n + " cards"}.`;
  $("fan").innerHTML = state.deck
    .map(
      (_, i) =>
        `<button type="button" class="cardback${state.taken.includes(i) ? " gone" : ""}" data-i="${i}" style="--tilt:${(Math.sin(i * 1.7) * 4).toFixed(1)}deg" aria-label="Card ${i + 1} of ${DECK_SIZE}, face down"></button>`,
    )
    .join("");
  $("autoPick").hidden = k >= n;
}

function pick(i) {
  const n = spread().pos.length;
  if (state.picks.length >= n || state.taken.includes(i)) return;
  state.taken.push(i);
  state.picks.push(state.deck[i]);
  drawPick();
  if (state.picks.length >= n) {
    state.flipped = Array(n).fill(false);
    state.guess = Array(n).fill(null);
    state.opts = [];
    state.sel = 0;
    setTimeout(() => go("read"), calm ? 0 : 650);
  }
}

function pickTheRest() {
  const n = spread().pos.length;
  while (state.picks.length < n) {
    let i;
    do {
      i = ri(DECK_SIZE);
    } while (state.taken.includes(i));
    pick(i);
  }
}

/* ---------- 4. unfold ---------- */
const faceImg = (pick) => `<img src="${CARDS[pick.c].img}" alt="" class="${pick.r ? "rev" : ""}">`;
const slotLabel = (i, turned) => {
  const pick = state.picks[i];
  return `${i + 1}. ${spread().pos[i][2]}: ${turned ? CARDS[pick.c].name + (pick.r ? ", reversed" : "") : "face down"}`;
};

function layout() {
  const pos = spread().pos;
  const el = $("spread");
  const avail = $("spreadwrap").clientWidth || 320;
  const [mx, my] = extent(pos);
  const cw = Math.max(40, Math.min(pos.length === 1 ? 190 : 136, (avail - 16) / (mx * CX + 1)));
  el.style.width = (mx * CX + 1) * cw + "px";
  el.style.height = (my * CY + RATIO) * cw + "px";
  [...el.children].forEach((slot, i) => {
    const p = pos[i];
    slot.style.left = p[0] * CX * cw + "px";
    slot.style.top = p[1] * CY * cw + "px";
    slot.style.width = cw + "px";
    slot.style.height = RATIO * cw + "px";
  });
}

function drawRead() {
  $("spread").innerHTML = spread()
    .pos.map((p, i) => {
      const turned = state.flipped[i];
      return `<button type="button" class="slot${p[4] ? " cross" : ""}${turned ? " flipped" : ""}${i === state.sel ? " sel" : ""}" data-s="${i}" aria-label="${esc(slotLabel(i, turned))}">
      <span class="num" aria-hidden="true">${i + 1}</span><span class="inner"><span class="face cardback"></span>
      <span class="face front">${turned ? faceImg(state.picks[i]) : ""}</span></span></button>`;
    })
    .join("");
  layout();
  drawBill();
}

/** The cream handbill beside the spread: riddle or meaning for the selected place. */
function drawBill() {
  const pos = spread().pos;
  const i = state.sel;
  const p = pos[i];
  const pick = state.picks[i];
  const card = CARDS[pick.c];
  const left = state.flipped.filter((x) => !x).length;
  let h = "";
  if (pos.length > 1) {
    h += `<ul class="places">${pos
      .map((q, j) => `<li><button type="button" data-go="${j}" class="${state.flipped[j] ? "turned" : ""}" ${j === i ? 'aria-current="true"' : ""}>${j + 1}. ${q[2]}</button></li>`)
      .join("")}</ul>`;
  }
  h += `<p class="where">${i + 1}. ${p[2]}</p><p class="ask">This place shows ${p[3]}.</p>`;
  if (!state.flipped[i]) {
    if (!state.opts[i]) state.opts[i] = riddleOptions(pick.c);
    h += `<p class="riddle">${card.riddle} Which card am I?</p><div class="opts">${state.opts[i]
      .map((o) => `<button type="button" data-guess="${o}">${CARDS[o].name}</button>`)
      .join("")}</div>
      <button type="button" class="linkbtn" data-guess="-1">No riddles. Just turn it over.</button>`;
  } else {
    if (state.guess[i] === true) h += `<p class="verdict">You named it. A coin rings in the bowl.</p>`;
    else if (state.guess[i] === false) h += `<p class="verdict">Not that one. The card forgives you.</p>`;
    h += `<div class="shown"><img src="${card.img}" alt="${esc(card.name)}${pick.r ? ", upside down" : ""}" class="${pick.r ? "rev" : ""}"><div>
      <h3>${card.name}${pick.r ? " <small>reversed</small>" : ""}</h3><p>${pick.r ? card.rev : card.up}</p></div></div>`;
    if (left) h += `<button type="button" class="btn" data-next="1">Next card</button>`;
  }
  if (!left) h += closing();
  $("bill").innerHTML = h;
}

function closing() {
  const n = state.picks.length;
  const won = state.guess.filter((x) => x === true).length;
  return `<div class="closing"><h3>The teller's last word</h3>
    <p class="ask">${state.intention ? `You asked: “${esc(state.intention)}”` : "You came with an open question."}</p>
    ${summaryLines(state.spread, state.picks)
      .map((line) => `<p>${esc(line)}</p>`)
      .join("")}
    <p class="ask">Riddles answered: ${won} of ${n}.</p>
    <div class="row"><button type="button" class="btn" data-copy="1">Copy the reading</button><button type="button" class="btn quiet" style="color:var(--ink);border-color:var(--velvet)" data-again="1">Shuffle again</button></div>
    <p class="ask" id="copymsg" hidden></p><textarea id="copyout" readonly hidden aria-label="The reading as text"></textarea></div>`;
}

/** Turn the card in place i. guess is the card index the player named, or -1 for no guess. */
function turn(i, guess) {
  if (state.flipped[i]) return;
  const pick = state.picks[i];
  if (guess >= 0) {
    state.guess[i] = guess === pick.c;
    if (state.guess[i]) coins(1);
  }
  state.flipped[i] = true;
  state.sel = i;
  const slot = $("spread").children[i];
  slot.querySelector(".front").innerHTML = faceImg(pick);
  slot.classList.add("flipped");
  slot.setAttribute("aria-label", slotLabel(i, true));
  drawBill();
}

function select(i) {
  state.sel = i;
  [...$("spread").children].forEach((slot, j) => slot.classList.toggle("sel", j === i));
  drawBill();
}

function copyReading() {
  const text = readingText(state.spread, state.picks, state.intention);
  const msg = $("copymsg");
  msg.hidden = false;
  const fail = () => {
    msg.textContent = "Copying is blocked here. Select the text below instead.";
    const out = $("copyout");
    out.hidden = false;
    out.value = text;
    out.select();
  };
  try {
    navigator.clipboard.writeText(text).then(() => {
      msg.textContent = "Copied. Fold it into your pocket.";
    }, fail);
  } catch {
    fail();
  }
}

function shuffleAgain() {
  reset({ ...freshReading({ intention: state.intention, spread: state.spread }), phase: "shuffle", duel: state.duel });
  render();
}

/* ---------- wiring ---------- */
export function initReading() {
  register("intent", drawIntent);
  register("shuffle", drawShuffle);
  register("pick", drawPick);
  register("read", drawRead);

  $("intention").addEventListener("input", (e) => {
    state.intention = e.target.value.trim();
  });
  document.querySelectorAll(".chip").forEach((b) =>
    b.addEventListener("click", () => {
      $("intention").value = state.intention = b.textContent;
    }),
  );
  $("spreads").addEventListener("change", (e) => {
    state.spread = e.target.value;
  });
  $("toShuffle").addEventListener("click", () => go("shuffle"));

  $("shuffleBtns").addEventListener("click", (e) => {
    const kind = e.target.dataset.sh;
    if (!kind) return;
    if (kind === "cut") startCut();
    else shuffle(kind);
  });
  $("cutBtns").addEventListener("click", (e) => {
    if (e.target.dataset.pile) endCut(+e.target.dataset.pile);
  });
  $("deck").addEventListener("click", (e) => {
    if ($("deck").classList.contains("cutting") && e.target.dataset.pile) endCut(+e.target.dataset.pile);
  });
  $("toPick").addEventListener("click", () => {
    if (!busy) go("pick");
  });

  $("fan").addEventListener("click", (e) => {
    if (e.target.dataset.i) pick(+e.target.dataset.i);
  });
  $("autoPick").addEventListener("click", pickTheRest);

  $("spread").addEventListener("click", (e) => {
    const slot = e.target.closest(".slot");
    if (slot) select(+slot.dataset.s);
  });
  $("bill").addEventListener("click", (e) => {
    const t = e.target.closest("button");
    if (!t) return;
    if (t.dataset.go) select(+t.dataset.go);
    else if (t.dataset.guess) turn(state.sel, +t.dataset.guess);
    else if (t.dataset.next) {
      const j = state.flipped.findIndex((x) => !x);
      if (j >= 0) select(j);
    } else if (t.dataset.again) shuffleAgain();
    else if (t.dataset.copy) copyReading();
  });
  new ResizeObserver(() => {
    if (state.phase === "read") layout();
  }).observe($("spreadwrap"));
}
