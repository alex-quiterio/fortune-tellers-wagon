/** The duel screen: one against the teller. The rules live in core/duel.ts. */
import { CARDS } from "../data/cards.ts";
import { DUEL_VERSION, WIN_AT, PRIZE, ELEMENTS, fighter, fallsFor, newDuel, playCard, nextTrick, playerWon } from "../core/duel.ts";
import { state } from "../state.ts";
import { $, esc, coins, clickedButton, calm, anim } from "./dom.ts";
import { register } from "./router.ts";
import type { Duel, Fighter, FightSide } from "../types.ts";

export function startDuel(): void {
  state.duel = newDuel();
}

/** True when a saved duel comes from this version of the rules. */
export const duelIsCurrent = (D: Duel | undefined): D is Duel => !!D && D.v === DUEL_VERSION;

function tellerLine(D: Duel, done: boolean, w: number): string {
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

const powerOf = (f: Fighter): string => (f.base === null ? "?" : String(f.base));
const elementChip = (f: Fighter): string => `<span class="el el-${f.el}">${ELEMENTS[f.el]}</span>`;
const abilityLine = (f: Fighter): string =>
  f.key
    ? `<span class="ab"><b>${f.ability}.</b> ${f.text}</span>`
    : `<span class="ab plain">No ability. It fights on power and element alone.</span>`;

/** A card's stats, as shown in the hand and under a face-up card. */
function plate(f: Fighter): string {
  return `<span class="nm">${f.name}</span><span class="tags">${elementChip(f)}<span class="price">falls for ${fallsFor(f)}</span></span>${abilityLine(f)}`;
}

function meter(who: string, score: number, lead: boolean): string {
  const pct = Math.min(100, Math.round((score / WIN_AT) * 100));
  return `<div class="meter${lead ? " lead" : ""}"><span>${who}</span><b>${score}<small> / ${WIN_AT}</small></b><i><i style="width:${pct}%"></i></i></div>`;
}

/** One side of the table after the cards are turned: the card and how its power added up. */
function sheet(who: string, c: number, side: FightSide, outcome: string): string {
  const f = fighter(c);
  return `<figure class="${outcome}"><div class="pic"><img class="pc" src="${CARDS[c].img}" alt="${esc(f.name)}"><span class="pw">${side.power}</span></div>
    <figcaption><b>${who}</b><span class="nm">${f.name}</span><span class="tags">${elementChip(f)}</span>${f.key ? abilityLine(f) : ""}<ol class="build">${side.log.map((l) => `<li>${esc(l)}</li>`).join("")}<li class="sum">Fights at ${side.power}</li></ol></figcaption></figure>`;
}

function arena(D: Duel): string {
  if (D.mine !== null && D.res) {
    const w = D.res.w;
    const mark = (side: number): string => (w === 0 ? "" : w === side ? "won" : "lost");
    return (
      sheet("The teller", D.hers, D.res.b, mark(-1)) +
      `<span class="vs" aria-hidden="true">vs</span>` +
      sheet("You", D.mine, D.res.a, mark(1))
    );
  }
  const f = fighter(D.hers);
  const hers = D.faceUp
    ? `<figure><div class="pic"><img class="pc" src="${CARDS[D.hers].img}" alt="${esc(f.name)}"><span class="pw">${powerOf(f)}</span></div><figcaption><b>The teller</b>${plate(f)}</figcaption></figure>`
    : `<figure><div class="pic"><div class="pc cardback" role="img" aria-label="The teller's card, face down"></div></div><figcaption><b>The teller</b>face down</figcaption></figure>`;
  return `${hers}<span class="vs" aria-hidden="true">vs</span><figure><div class="pic"><div class="pc empty">Play a card from your hand</div></div><figcaption><b>You</b></figcaption></figure>`;
}

function verdict(D: Duel): string {
  const r = D.res!;
  const net = [r.gain[0] - r.strip[0], r.gain[1] - r.strip[1]];
  const pts = (n: number): string => `${n > 0 ? "+" : ""}${n}`;
  const head = r.w > 0 ? "The trick is yours." : r.w < 0 ? "The teller takes it." : "A tie.";
  const notes = [r.rule, ...r.notes].filter((n): n is string => !!n);
  return `<b>${head}</b><span class="tally2"><span>You <b>${pts(net[0])}</b></span><span>The teller <b>${pts(net[1])}</b></span></span>
    <ul>${notes.map((n) => `<li>${esc(n)}</li>`).join("")}</ul>`;
}

function chips(D: Duel, done: boolean): string {
  const out: string[] = [];
  if (D.pot) out.push(`<li><b>${D.pot}</b> on the cloth from a tie</li>`);
  if (D.buff.you) out.push(`<li>Blessing: your next card fights with <b>+${D.buff.you}</b></li>`);
  if (D.buff.her) out.push(`<li>Blessing: her ${done ? "next" : "face-down"} card fights with <b>+${D.buff.her}</b></li>`);
  if (done && D.draw.you) out.push(`<li>Rise: you draw an extra card</li>`);
  if (done && D.sightNext) out.push(`<li>Second sight: her next card lies face up</li>`);
  out.push(`<li><b>${D.deck.length}</b> cards left in the deck</li>`);
  return out.join("");
}

function drawDuel(): void {
  const D = state.duel;
  if (!D) return;
  const done = D.mine !== null;
  $("duelSay").textContent = tellerLine(D, done, D.res?.w ?? 0);
  $("duelScore").innerHTML = meter("You", D.sy, D.sy > D.sh) + meter("The teller", D.sh, D.sh > D.sy);
  $("duelChips").innerHTML = chips(D, done);
  $("arena").innerHTML = arena(D);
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

/* ---------- the fight, acted out ---------- */
const ELEMENT_COLOURS = ["#ff9a57", "#6fd0f2", "#e6defc", "#b5d46f"];
/** How sparks of each element fly: [spread sideways, lift (negative rises), fall, size, round?] */
const SPARK_STYLE: [number, number, number, number, boolean][] = [
  [150, -190, 40, 7, true], // fire leaps upward
  [170, -60, 210, 8, true], // water splashes and drops
  [260, -40, 20, 5, true], // air drifts wide
  [130, -30, 170, 10, false], // earth breaks into heavy shards
];
let fights = 0;

function burst(arena: HTMLElement, el: number, big: boolean): void {
  const clash = document.createElement("div");
  clash.className = "clash";
  clash.style.setProperty("--c", ELEMENT_COLOURS[el]);
  arena.appendChild(clash);
  const [wide, lift, fall, size, round] = SPARK_STYLE[el];
  for (let k = 0; k < (big ? 34 : 22); k++) {
    const spark = document.createElement("i");
    const s = size * (0.5 + Math.random());
    spark.style.cssText = `width:${s}px;height:${s}px;border-radius:${round ? "50%" : "2px"}`;
    clash.appendChild(spark);
    const dx = (Math.random() * 2 - 1) * wide;
    const up = lift * (0.3 + Math.random());
    void anim(
      spark,
      [
        { transform: "translate(-50%,-50%) scale(1)", opacity: 1 },
        { transform: `translate(${dx * 0.7}px,${up}px) scale(1) rotate(${Math.random() * 200}deg)`, opacity: 1, offset: 0.45 },
        { transform: `translate(${dx}px,${up + fall * (0.5 + Math.random())}px) scale(0.2) rotate(${Math.random() * 500}deg)`, opacity: 0 },
      ],
      { duration: 800 + Math.random() * 600, easing: "cubic-bezier(.15,.7,.3,1)", fill: "forwards" },
    );
  }
  setTimeout(() => clash.remove(), 1600);
}

/** Cards fly in, strike, burst in the winner's element; then the result settles and the points float up. */
function fightFx(D: Duel): void {
  const r = D.res;
  if (calm || !r || D.mine === null) return;
  const id = fights;
  const arena = $("arena");
  const figures = Array.from(arena.querySelectorAll("figure"));
  const marks = figures.map((f) => f.className);
  figures.forEach((f) => (f.className = "pending"));
  arena.classList.add("fight");
  for (const late of [$("duelWhy"), $("duelBtns"), $("duelScore")]) {
    late.classList.remove("late");
    void late.offsetWidth; // restart the animation
    late.classList.add("late");
  }
  const winner = r.w > 0 ? D.mine : D.hers;
  const el = Math.max(0, fighter(winner).el);

  setTimeout(() => {
    if (id !== fights) return;
    burst(arena, r.w === 0 ? 2 : el, fighter(winner).kind === "trump");
    const shout = r.rule?.includes(":") ? r.rule.split(":")[0] : r.w === 0 ? "A tie" : "";
    if (shout && shout.length < 30) {
      const banner = document.createElement("div");
      banner.className = "shout";
      banner.textContent = shout;
      arena.appendChild(banner);
      setTimeout(() => banner.remove(), 1500);
    }
  }, 600);

  setTimeout(() => {
    if (id !== fights) return;
    figures.forEach((f, i) => (f.className = marks[i]));
    /* figures are [the teller, you]; gain and strip are [you, the teller] */
    [1, 0].forEach((side, i) => {
      const net = r.gain[side] - r.strip[side];
      if (!net) return;
      const float = document.createElement("span");
      float.className = `gainfx${net < 0 ? " loss" : ""}`;
      float.textContent = `${net > 0 ? "+" : "\u2212"}${Math.abs(net)}`;
      figures[i].querySelector(".pic")?.appendChild(float);
      setTimeout(() => float.remove(), 1700);
    });
  }, 1000);

  setTimeout(() => {
    if (id === fights) arena.classList.remove("fight");
  }, 2400);
}

export function initDuel(): void {
  register("duel", drawDuel);
  $("p-duel").addEventListener("click", (e) => {
    const t = clickedButton(e);
    const D = state.duel;
    if (!t || !D) return;
    let fought = false;
    if (t.dataset.play) {
      const won = playCard(D, Number(t.dataset.play));
      fought = D.mine !== null;
      if (won && playerWon(D)) coins(PRIZE);
    } else if (t.dataset.next) nextTrick(D);
    else if (t.dataset.newduel) startDuel();
    else return;
    fights++;
    drawDuel();
    if (fought) fightFx(D);
  });
}
