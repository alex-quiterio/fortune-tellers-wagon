/** Entry point: boots the state, wires the two modes, hands over to the router. */
import { DECK_SIZE } from "./core/deck.ts";
import { state, reset, freshReading } from "./state.ts";
import { $, coins } from "./ui/dom.ts";
import { render, isSideMode } from "./ui/router.ts";
import type { SideMode } from "./ui/router.ts";
import { initReading } from "./ui/reading.ts";
import { initDuel, startDuel, duelIsCurrent } from "./ui/duel.ts";
import { initBook } from "./ui/book.ts";
import { initMotes } from "./ui/motes.ts";
import { initInstall } from "./ui/install.ts";
import type { GameState } from "./types.ts";

/** The hot-reload hooks the Claude artifact viewer offers. Absent everywhere else. */
interface HotReload {
  ready?: (start: (saved: Partial<GameState>) => void) => void;
  snapshot?: (take: () => GameState) => void;
  data?: Partial<GameState>;
}
declare global {
  interface Window {
    claude?: { hot?: HotReload };
  }
}

/** Open the duel or the card book, remembering where the reading was. */
function openMode(mode: SideMode): void {
  if (state.phase === mode) return;
  if (!isSideMode(state.phase)) state.back = state.phase;
  if (mode === "duel" && (!state.duel || state.duel.over)) startDuel();
  state.phase = mode;
}

function initModes(): void {
  $("modeDuel").addEventListener("click", () => {
    openMode("duel");
    render();
  });
  $("modeBook").addEventListener("click", () => {
    openMode("book");
    render();
  });
  $("modeRead").addEventListener("click", () => {
    if (!isSideMode(state.phase)) return;
    state.phase = state.back || "intent";
    render();
  });
  $("restart").addEventListener("click", () => {
    if (state.phase === "duel") startDuel();
    else reset({ ...freshReading({ birth: state.birth }), duel: state.duel, book: state.book });
    render();
  });
}

/** saved is the last snapshot when the viewer reloads the page in place, or {}. */
function start(saved: Partial<GameState>): void {
  const usable = Array.isArray(saved?.deck) && saved.deck.length === DECK_SIZE;
  reset(usable ? (saved as GameState) : freshReading());
  if (typeof state.birth !== "string") state.birth = "";
  /* a duel saved under older rules cannot be continued */
  if (!duelIsCurrent(state.duel)) {
    delete state.duel;
    if (state.phase === "duel") state.phase = "intent";
  }
  if (location.hash === "#duel") openMode("duel");
  if (location.hash === "#book") openMode("book");
  coins();
  initReading();
  initDuel();
  initBook();
  initModes();
  initMotes();
  initInstall();
  render();
  window.claude?.hot?.snapshot?.(() => state);
}

const hot = window.claude?.hot;
if (hot?.ready) hot.ready(start);
else start(hot?.data ?? {});
