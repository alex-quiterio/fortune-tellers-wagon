/** The reading: intention, shuffle, choose, unfold. */
import { CARDS } from "../data/cards.ts";
import { SPREADS, CX, CY, RATIO } from "../data/spreads.ts";
import type { Position, Spread } from "../data/spreads.ts";
import { rnd, ri } from "../core/random.ts";
import { DECK_SIZE, riffle, overhand, scatter, cutDeck } from "../core/deck.ts";
import { riddleOptions, summaryLines, readingText } from "../core/reading.ts";
import { numberReading, lifePath, birthCards, cardLore } from "../core/numerology.ts";
import { dayKey, drawDaily, dailyFor } from "../core/daily.ts";
import type { DailyCard } from "../core/daily.ts";
import { loreHtml } from "./lore.ts";
import { shareReadingImage } from "./share.ts";
import { state, reset, freshReading } from "../state.ts";
import { $, esc, calm, anim, coins, clickedButton } from "./dom.ts";
import { register, render, go } from "./router.ts";
import type { Drawn } from "../types.ts";

const spread = (): Spread => SPREADS[state.spread];
const extent = (pos: Position[]): [number, number] => [Math.max(...pos.map((p) => p[0])), Math.max(...pos.map((p) => p[1]))];
const kids = (id: string): HTMLElement[] => Array.from($(id).children) as HTMLElement[];

/* ---------- 1. intention ---------- */
/** Under the birth date: the life path and birth cards it gives, shown as soon as a date is in. */
function drawBirth(): void {
  const path = lifePath(state.birth);
  const cards = birthCards(state.birth);
  $("birthSay").innerHTML = path
    ? `${cards.map((c) => `<img src="${CARDS[c].img}" alt="">`).join("")}
       <p><b>Life path ${path.number}</b><br>${cards.length > 1 ? "Birth cards" : "Birth card"}: ${cards.map((c) => CARDS[c].name).join(", ")}</p>`
    : "";
}

const DAILY_KEY = "wagon-daily";

function savedDaily(): DailyCard | null {
  try {
    return dailyFor(JSON.parse(localStorage.getItem(DAILY_KEY) ?? "null"), dayKey(new Date()), CARDS.length);
  } catch {
    return null;
  }
}

/** The card of the day: a face-down card to draw, or today's card once drawn. */
function drawDailyCard(fresh = false): void {
  const today = savedDaily();
  if (!today) {
    $("daily").innerHTML = `<div class="dailycard cardback" aria-hidden="true"></div>
      <p>One card for today. It stays the same until midnight.</p>
      <button type="button" class="btn" data-daily="draw">Draw today's card</button>`;
    return;
  }
  const card = CARDS[today.c];
  const lore = cardLore(today.c);
  $("daily").innerHTML =
    `<img class="dailycard${today.r ? " rev" : ""}${fresh ? " turning" : ""}" src="${card.img}" alt="${esc(card.name)}${today.r ? ", reversed" : ""}">
    <h4>${card.name}${today.r ? " <small>reversed</small>" : ""}</h4>
    <p>${today.r ? card.rev : card.up}</p>
    <p class="askq">${lore.ask}</p>
    <button type="button" class="btn quiet" data-daily="book">Read it in the card book</button>`;
}

function dailyClick(e: Event): void {
  const what = clickedButton(e)?.dataset.daily;
  if (what === "draw") {
    try {
      localStorage.setItem(DAILY_KEY, JSON.stringify(drawDaily(dayKey(new Date()))));
    } catch {
      /* storage is blocked: the card is shown for this visit only */
    }
    drawDailyCard(true);
    if (!savedDaily()) $("daily").insertAdjacentHTML("beforeend", `<p class="hint">This browser would not let me keep it; draw again.</p>`);
  } else if (what === "book") {
    const today = savedDaily();
    if (!today) return;
    state.book = { sel: today.c, group: "all" };
    state.back = state.phase;
    go("book");
  }
}

function drawGoHint(): void {
  const s = spread();
  $("goHint").textContent = `${s.name}, ${s.pos.length} ${s.pos.length > 1 ? "cards" : "card"}.`;
}

function drawIntent(): void {
  drawBirth();
  drawDailyCard();
  drawGoHint();
  $<HTMLTextAreaElement>("intention").value = state.intention;
  const birth = $<HTMLInputElement>("birth");
  birth.value = state.birth;
  birth.max = new Date().toISOString().slice(0, 10);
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

function drawShuffle(): void {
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

function tally(say?: string): void {
  const n = state.shuffles;
  $("tally").textContent = n ? `Shuffled ${n} ${n === 1 ? "time" : "times"}.` : "";
  $<HTMLButtonElement>("toPick").disabled = !n;
  $("pickHint").hidden = !!n;
  if (say) $("shuffleSay").textContent = say;
}

interface Move {
  apply: (deck: Drawn[]) => Drawn[];
  /** speed 1 is the full flourish; higher plays it faster. */
  show: (cards: HTMLElement[], speed: number) => Promise<unknown>[];
}
type MoveKind = "riffle" | "overhand" | "scatter";

const MOVES: Record<MoveKind, Move> = {
  riffle: {
    apply: riffle,
    show: (cards, speed) =>
      cards.map((c, i) => {
        const s = i % 2 ? 1 : -1;
        const out = `translateX(${s * 70}%) rotate(${s * 9}deg)`;
        return anim(
          c,
          [{ transform: "none" }, { transform: out, offset: 0.35 }, { transform: out, offset: 0.35 + i * 0.025 }, { transform: "none" }],
          { duration: 1100 / speed },
        );
      }),
  },
  overhand: {
    apply: overhand,
    show: (cards, speed) =>
      cards.map((c, i) =>
        anim(c, [{ transform: "none" }, { transform: "translateY(-105%) rotate(-4deg)" }, { transform: "none" }], {
          duration: 520 / speed,
          delay: ((STACK - 1 - i) * 55) / speed,
        }),
      ),
  },
  scatter: {
    apply: scatter,
    show: (cards, speed) =>
      cards.map((c) => {
        const t = `translate(${(rnd() * 260 - 130).toFixed(0)}%,${(rnd() * 70 - 35).toFixed(0)}%) rotate(${(rnd() * 360).toFixed(0)}deg)`;
        return anim(c, [{ transform: "none" }, { transform: t, offset: 0.3 }, { transform: t, offset: 0.65 }, { transform: "none" }], {
          duration: 1500 / speed,
        });
      }),
  },
};
const isMove = (kind: string): kind is MoveKind => kind in MOVES;

const MAX_TIMES = 21;

/** How many times to repeat a shuffle, from the Times box, kept between 1 and MAX_TIMES. */
function timesAsked(): number {
  const box = $<HTMLInputElement>("times");
  const n = Math.min(MAX_TIMES, Math.max(1, Math.round(Number(box.value)) || 1));
  box.value = String(n);
  return n;
}

/** Do one kind of shuffle a number of times, faster the more there are. */
async function shuffle(kind: MoveKind, times: number): Promise<void> {
  if (busy) return;
  busy = true;
  const speed = Math.min(6, Math.max(1, times / 2.5));
  for (let k = 0; k < times; k++) {
    state.deck = MOVES[kind].apply(state.deck);
    await Promise.all(MOVES[kind].show(kids("deck"), speed));
    state.shuffles++;
    tally(times > 1 ? `${k + 1} of ${times}…` : undefined);
  }
  busy = false;
  tally(SAYS[kind][ri(2)]);
}

/* the top cards of the stack are the last children */
const pileOf = (i: number): number => (i < 5 ? 2 : i < 11 ? 1 : 0);

/** How many cuts were asked for, and whether the table is waiting for the player to choose a pile. */
let cutsAsked = 1;
let choosing = false;

const pause = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, calm ? 0 : ms));

function splitPiles(): void {
  kids("deck").forEach((c, i) => {
    c.style.transition = calm ? "none" : "transform .4s";
    c.style.transform = `translateX(${(pileOf(i) - 1) * 112}%)`;
    c.dataset.pile = String(pileOf(i));
  });
}

function gatherPiles(): void {
  kids("deck").forEach((c) => {
    c.style.transform = "none";
  });
}

/** Lift the chosen pile a little, so the eye follows which one goes on top. */
function liftPile(pile: number): void {
  kids("deck").forEach((c, i) => {
    if (pileOf(i) === pile) c.style.transform = `translateX(${(pile - 1) * 112}%) translateY(-12%)`;
  });
}

/** Cut the deck in three. The player chooses a pile once; any further cuts repeat that choice. */
function startCut(times: number): void {
  if (busy) return;
  busy = true;
  cutsAsked = times;
  choosing = true;
  $("shuffleBtns").hidden = true;
  $("cutBtns").hidden = false;
  $("deck").classList.add("cutting");
  splitPiles();
  const more = times > 1 ? ` I will cut the same way ${times} times.` : "";
  $("shuffleSay").textContent = `Three piles. One of them is warmer than the others.${more}`;
}

async function endCut(pile: number): Promise<void> {
  if (!choosing) return;
  choosing = false;
  $("deck").classList.remove("cutting");
  $("cutBtns").hidden = true;
  const speed = Math.min(6, Math.max(1, cutsAsked / 2.5));
  for (let k = 0; k < cutsAsked; k++) {
    if (k > 0) {
      splitPiles();
      await pause(450 / speed);
    }
    liftPile(pile);
    await pause(300 / speed);
    state.deck = cutDeck(state.deck, pile);
    gatherPiles();
    state.shuffles++;
    tally(cutsAsked > 1 ? `${k + 1} of ${cutsAsked}\u2026` : undefined);
    await pause(450 / speed);
  }
  $("shuffleBtns").hidden = false;
  busy = false;
  tally(SAYS.cut[ri(2)]);
}

/* ---------- 3. choose ---------- */
function drawPick(): void {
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

function pick(i: number): void {
  const n = spread().pos.length;
  if (state.picks.length >= n || state.taken.includes(i)) return;
  state.taken.push(i);
  state.picks.push(state.deck[i]);
  drawPick();
  if (state.picks.length >= n) {
    state.flipped = Array<boolean>(n).fill(false);
    state.guess = Array<boolean | null>(n).fill(null);
    state.opts = [];
    state.sel = 0;
    setTimeout(() => go("read"), calm ? 0 : 650);
  }
}

function pickTheRest(): void {
  const n = spread().pos.length;
  while (state.picks.length < n) {
    let i: number;
    do {
      i = ri(DECK_SIZE);
    } while (state.taken.includes(i));
    pick(i);
  }
}

/* ---------- 4. unfold ---------- */
const faceImg = (drawn: Drawn): string => `<img src="${CARDS[drawn.c].img}" alt="" class="${drawn.r ? "rev" : ""}">`;
const slotLabel = (i: number, turned: boolean): string => {
  const drawn = state.picks[i];
  return `${i + 1}. ${spread().pos[i][2]}: ${turned ? CARDS[drawn.c].name + (drawn.r ? ", reversed" : "") : "face down"}`;
};

function layout(): void {
  const pos = spread().pos;
  const el = $("spread");
  const avail = $("spreadwrap").clientWidth || 320;
  const [mx, my] = extent(pos);
  const cw = Math.max(40, Math.min(pos.length === 1 ? 230 : 184, (avail - 16) / (mx * CX + 1)));
  el.classList.toggle("tiny", cw < 84);
  el.style.width = (mx * CX + 1) * cw + "px";
  el.style.height = (my * CY + RATIO) * cw + "px";
  kids("spread").forEach((slot, i) => {
    const p = pos[i];
    slot.style.left = p[0] * CX * cw + "px";
    slot.style.top = p[1] * CY * cw + "px";
    slot.style.width = cw + "px";
    slot.style.height = RATIO * cw + "px";
  });
}

function drawRead(): void {
  $("spread").innerHTML = spread()
    .pos.map((p, i) => {
      const turned = state.flipped[i];
      return `<button type="button" class="slot${p[4] ? " cross" : ""}${turned ? " flipped" : ""}${i === state.sel ? " sel" : ""}" data-s="${i}" aria-label="${esc(slotLabel(i, turned))}">
      <span class="num" aria-hidden="true">${i + 1}</span><span class="tag" aria-hidden="true">${p[2]}</span><span class="inner"><span class="face cardback"></span>
      <span class="face front">${turned ? faceImg(state.picks[i]) : ""}</span></span></button>`;
    })
    .join("");
  layout();
  drawBill();
  drawLastWord();
}

/** The cream handbill beside the spread: riddle or meaning for the selected place. */
function drawBill(): void {
  const pos = spread().pos;
  const i = state.sel;
  const p = pos[i];
  const drawn = state.picks[i];
  const card = CARDS[drawn.c];
  const left = state.flipped.filter((x) => !x).length;
  let h = "";
  if (pos.length > 1) {
    h += `<ul class="places">${pos
      .map(
        (q, j) =>
          `<li><button type="button" data-go="${j}" class="${state.flipped[j] ? "turned" : ""}" ${j === i ? 'aria-current="true"' : ""}>${j + 1}. ${q[2]}</button></li>`,
      )
      .join("")}</ul>`;
  }
  h += `<p class="where">${i + 1}. ${p[2]}</p><p class="ask">This place shows ${p[3]}.</p>`;
  if (!state.flipped[i]) {
    const options = (state.opts[i] ??= riddleOptions(drawn.c));
    h += `<p class="riddle">${card.riddle} Which card am I?</p><div class="opts">${options
      .map((o) => `<button type="button" data-guess="${o}">${CARDS[o].name}</button>`)
      .join("")}</div>
      <button type="button" class="linkbtn" data-guess="-1">No riddles. Just turn it over.</button>`;
  } else {
    if (state.guess[i] === true) h += `<p class="verdict">You named it. A coin rings in the bowl.</p>`;
    else if (state.guess[i] === false) h += `<p class="verdict">Not that one. The card forgives you.</p>`;
    h += `<div class="shown"><img src="${card.img}" alt="${esc(card.name)}${drawn.r ? ", upside down" : ""}" class="${drawn.r ? "rev" : ""}"><div>
      <h3>${card.name}${drawn.r ? " <small>reversed</small>" : ""}</h3><p>${drawn.r ? card.rev : card.up}</p></div></div>`;
    h += loreHtml(drawn.c, drawn.r);
    if (left) h += `<button type="button" class="btn" data-next="1">Next card</button>`;
  }
  if (!left) h += `<button type="button" class="btn" data-last="1">Hear the teller's last word</button>`;
  $("bill").innerHTML = h;
}

/** The teller's last word and the numbers, laid under the spread once every card is turned. */
function closing(): string {
  const n = state.picks.length;
  const won = state.guess.filter((x) => x === true).length;
  const numbers = numberReading(state.picks, state.intention, state.birth);
  const quint = CARDS[numbers.quint.trump];
  const paragraphs = (lines: string[]): string => lines.map((line) => `<p>${esc(line)}</p>`).join("");
  return `<h2>The teller's last word</h2>
    <p class="ask">${state.intention ? `You asked: “${esc(state.intention)}”` : "You came with an open question."}</p>
    <div class="closing">
      <section><h3>What the cards say together</h3>${paragraphs(summaryLines(state.spread, state.picks))}
        <p class="ask">Riddles answered: ${won} of ${n}.</p></section>
      <section><h3>The numbers</h3>
        <div class="quint"><img src="${quint.img}" alt="${esc(quint.name)}"><div>${paragraphs(numbers.lines)}</div></div>
        ${state.birth ? "" : `<p class="ask">Give your birth date on the first screen and the numbers will include your life path and birth cards.</p>`}</section>
    </div>
    <div class="row"><button type="button" class="btn" data-pic="1">Share as a picture</button><button type="button" class="btn quiet" data-copy="1">Copy as text</button><button type="button" class="btn quiet" data-again="1">Shuffle again</button></div>
    <p class="ask" id="copymsg" hidden></p><textarea id="copyout" readonly hidden aria-label="The reading as text"></textarea>`;
}

const allTurned = (): boolean => state.flipped.length > 0 && state.flipped.every(Boolean);

function drawLastWord(): void {
  const panel = $("lastword");
  panel.hidden = !allTurned();
  panel.innerHTML = allTurned() ? closing() : "";
}

/** A burst of candle sparks from a card as it turns. */
function sparks(slot: HTMLElement): void {
  if (calm) return;
  for (let k = 0; k < 18; k++) {
    const spark = document.createElement("span");
    spark.className = "spark";
    slot.appendChild(spark);
    const angle = rnd() * Math.PI * 2;
    const far = 70 + rnd() * 110;
    const to = `translate(${(Math.cos(angle) * far).toFixed(0)}px, ${(Math.sin(angle) * far).toFixed(0)}px) scale(0.2)`;
    void anim(
      spark,
      [
        { transform: "translate(0, 0) scale(1)", opacity: 0 },
        { opacity: 1, offset: 0.15 },
        { transform: to, opacity: 0 },
      ],
      {
        duration: 700 + rnd() * 500,
        delay: 380,
        easing: "ease-out",
        fill: "both",
      },
    ).then(() => spark.remove());
  }
}

/** Lean a card toward the pointer and slide a glint across its face. */
function initTilt(): void {
  if (calm) return;
  const table = $("spread");
  let leaning: HTMLElement | null = null;
  const settle = (): void => {
    if (!leaning) return;
    leaning.classList.remove("tilting");
    for (const v of ["--rx", "--ry", "--mx"]) leaning.style.removeProperty(v);
    leaning = null;
  };
  table.addEventListener("pointermove", (e) => {
    const slot = (e.target as HTMLElement).closest<HTMLElement>(".slot");
    if (slot !== leaning) settle();
    if (!slot || slot.classList.contains("cross")) return;
    leaning = slot;
    const box = slot.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width;
    const y = (e.clientY - box.top) / box.height;
    slot.classList.add("tilting");
    slot.style.setProperty("--ry", `${((x - 0.5) * 18).toFixed(1)}deg`);
    slot.style.setProperty("--rx", `${((0.5 - y) * 12).toFixed(1)}deg`);
    slot.style.setProperty("--mx", `${((1 - x) * 100).toFixed(0)}%`);
  });
  table.addEventListener("pointerleave", settle);
}

/** Turn the card in place i. guess is the card index the player named, or -1 for no guess. */
function turn(i: number, guess: number): void {
  if (state.flipped[i]) return;
  const drawn = state.picks[i];
  if (guess >= 0) {
    state.guess[i] = guess === drawn.c;
    if (state.guess[i]) coins(1);
  }
  state.flipped[i] = true;
  state.sel = i;
  const slot = kids("spread")[i];
  slot.querySelector(".front")!.innerHTML = faceImg(drawn);
  slot.classList.add("flipped", "burst");
  sparks(slot);
  slot.setAttribute("aria-label", slotLabel(i, true));
  drawBill();
  if (allTurned()) drawLastWord();
}

function select(i: number): void {
  state.sel = i;
  kids("spread").forEach((slot, j) => slot.classList.toggle("sel", j === i));
  drawBill();
}

function copyReading(): void {
  const numbers = numberReading(state.picks, state.intention, state.birth);
  const text = [readingText(state.spread, state.picks, state.intention), "", "The numbers", ...numbers.lines].join("\n");
  const msg = $("copymsg");
  msg.hidden = false;
  const fail = (): void => {
    msg.textContent = "Copying is blocked here. Select the text below instead.";
    const out = $<HTMLTextAreaElement>("copyout");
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

async function sharePicture(button: HTMLElement): Promise<void> {
  const msg = $("copymsg");
  msg.hidden = false;
  msg.textContent = "Painting the picture\u2026";
  button.setAttribute("disabled", "");
  try {
    msg.textContent = await shareReadingImage();
    msg.hidden = !msg.textContent;
  } catch {
    msg.textContent = "The picture could not be made in this browser. Copy the reading as text instead.";
  }
  button.removeAttribute("disabled");
}

function shuffleAgain(): void {
  reset({ ...freshReading(state), phase: "shuffle", duel: state.duel, book: state.book });
  render();
}

/* ---------- wiring ---------- */
export function initReading(): void {
  register("intent", drawIntent);
  register("shuffle", drawShuffle);
  register("pick", drawPick);
  register("read", drawRead);

  $<HTMLTextAreaElement>("intention").addEventListener("input", (e) => {
    state.intention = (e.target as HTMLTextAreaElement).value.trim();
  });
  $<HTMLInputElement>("birth").addEventListener("change", (e) => {
    state.birth = (e.target as HTMLInputElement).value;
    drawBirth();
  });
  document.querySelectorAll<HTMLElement>(".chip").forEach((b) =>
    b.addEventListener("click", () => {
      $<HTMLTextAreaElement>("intention").value = state.intention = b.textContent ?? "";
    }),
  );
  $("spreads").addEventListener("change", (e) => {
    state.spread = (e.target as HTMLInputElement).value;
    drawGoHint();
  });
  $("daily").addEventListener("click", dailyClick);
  $("toShuffle").addEventListener("click", () => go("shuffle"));

  $("shuffleBtns").addEventListener("click", (e) => {
    const kind = clickedButton(e)?.dataset.sh;
    if (!kind) return;
    if (kind === "cut") startCut(timesAsked());
    else if (isMove(kind)) void shuffle(kind, timesAsked());
  });
  $("cutBtns").addEventListener("click", (e) => {
    const pile = clickedButton(e)?.dataset.pile;
    if (pile) void endCut(Number(pile));
  });
  $("deck").addEventListener("click", (e) => {
    const pile = (e.target as HTMLElement).dataset.pile;
    if (pile) void endCut(Number(pile));
  });
  $("toPick").addEventListener("click", () => {
    if (!busy) go("pick");
  });

  $("fan").addEventListener("click", (e) => {
    const i = clickedButton(e)?.dataset.i;
    if (i) pick(Number(i));
  });
  $("autoPick").addEventListener("click", pickTheRest);

  $("spread").addEventListener("click", (e) => {
    const slot = (e.target as HTMLElement).closest<HTMLElement>(".slot");
    if (slot) select(Number(slot.dataset.s));
  });
  $("bill").addEventListener("click", (e) => {
    const t = clickedButton(e);
    if (!t) return;
    if (t.dataset.go) select(Number(t.dataset.go));
    else if (t.dataset.guess) turn(state.sel, Number(t.dataset.guess));
    else if (t.dataset.next) {
      const j = state.flipped.findIndex((x) => !x);
      if (j >= 0) select(j);
    } else if (t.dataset.last) $("lastword").scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
  });
  $("lastword").addEventListener("click", (e) => {
    const t = clickedButton(e);
    if (t?.dataset.again) shuffleAgain();
    else if (t?.dataset.copy) copyReading();
    else if (t?.dataset.pic) void sharePicture(t);
  });
  initTilt();
  new ResizeObserver(() => {
    if (state.phase === "read") layout();
  }).observe($("spreadwrap"));
}
