/** The card book: every card face up, with its meanings, lore and duel stats. */
import { CARDS } from "../data/cards.ts";
import { BOOK_GROUPS, cardPlace, findCards } from "../core/book.ts";
import { ELEMENTS, fighter, fallsFor } from "../core/duel.ts";
import { state } from "../state.ts";
import { $, esc, calm, clickedButton } from "./dom.ts";
import { register } from "./router.ts";
import { loreHtml } from "./lore.ts";

const book = (): { sel: number; group: string } => (state.book ??= { sel: 0, group: "all" });
const query = (): string => $<HTMLInputElement>("bookq").value.trim();

function drawGroups(): void {
  $("bookGroups").innerHTML = BOOK_GROUPS.map(
    (g) => `<button type="button" class="chip" data-group="${g.key}" aria-pressed="${g.key === book().group}">${g.name}</button>`,
  ).join("");
}

function drawGrid(): void {
  const found = findCards(book().group, query());
  $("bookCount").textContent = found.length === 1 ? "1 card." : `${found.length} cards.`;
  $("bookGrid").innerHTML =
    found
      .map(
        (c) =>
          `<button type="button" data-card="${c}" aria-pressed="${c === book().sel}"><img src="${CARDS[c].img}" alt="" loading="lazy"><span>${CARDS[c].name}</span></button>`,
      )
      .join("") || `<p class="hint">No card answers to that. Try a name, or a word like hope, money or ending.</p>`;
}

function drawCard(): void {
  const c = book().sel;
  const card = CARDS[c];
  const f = fighter(c);
  const power = f.base === null ? "6 to 16, rolled" : String(f.base);
  $("bookCard").innerHTML = `<div class="shown"><img src="${card.img}" alt="${esc(card.name)}"><div>
      <h3>${card.name}</h3><p class="ask">${cardPlace(c)}.</p>
      <p class="riddle">\u201C${card.riddle}\u201D</p></div></div>
    <dl class="meanings"><div><dt>Upright</dt><dd>${card.up}</dd></div><div><dt>Reversed</dt><dd>${card.rev}</dd></div></dl>
    ${loreHtml(c, false)}
    <div class="induel"><h4>In the duel</h4>
      <p><span class="el el-${f.el}">${ELEMENTS[f.el]}</span> Power ${power}. Falls for ${fallsFor(f)}.</p>
      <p>${f.key ? `<b>${f.ability}.</b> ${f.text}` : "No ability. It fights on power and element alone."}</p></div>
    <div class="row"><button type="button" class="btn quiet" data-step="-1">Previous card</button><button type="button" class="btn quiet" data-step="1">Next card</button></div>`;
}

function open(c: number, reveal: boolean): void {
  book().sel = c;
  $("bookGrid")
    .querySelectorAll<HTMLElement>("button")
    .forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.card) === c)));
  drawCard();
  if (reveal) $("bookCard").scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" });
}

function drawBook(): void {
  drawGroups();
  drawGrid();
  drawCard();
}

export function initBook(): void {
  register("book", drawBook);
  $("bookq").addEventListener("input", drawGrid);
  $("bookGroups").addEventListener("click", (e) => {
    const group = clickedButton(e)?.dataset.group;
    if (!group) return;
    book().group = group;
    drawGroups();
    drawGrid();
  });
  $("bookGrid").addEventListener("click", (e) => {
    const c = clickedButton(e)?.dataset.card;
    if (c) open(Number(c), true);
  });
  $("bookCard").addEventListener("click", (e) => {
    const step = clickedButton(e)?.dataset.step;
    if (step) open((book().sel + Number(step) + CARDS.length) % CARDS.length, false);
  });
}
