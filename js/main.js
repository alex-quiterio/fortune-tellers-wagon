/** Entry point: boots the state, wires the two modes, hands over to the router. */
import { DECK_SIZE } from "./core/deck.js";
import { state, reset, freshReading } from "./state.js";
import { $, coins } from "./ui/dom.js";
import { render } from "./ui/router.js";
import { initReading } from "./ui/reading.js";
import { initDuel, startDuel, duelIsCurrent } from "./ui/duel.js";
import { initMotes } from "./ui/motes.js";

function initModes() {
  $("modeDuel").addEventListener("click", () => {
    if (state.phase === "duel") return;
    state.back = state.phase;
    if (!state.duel || state.duel.over) startDuel();
    state.phase = "duel";
    render();
  });
  $("modeRead").addEventListener("click", () => {
    if (state.phase !== "duel") return;
    state.phase = state.back || "intent";
    render();
  });
  $("restart").addEventListener("click", () => {
    if (state.phase === "duel") startDuel();
    else reset({ ...freshReading(), duel: state.duel });
    render();
  });
}

/** saved is the last snapshot when the viewer reloads the page in place, or {}. */
function start(saved) {
  const usable = saved && Array.isArray(saved.deck) && saved.deck.length === DECK_SIZE;
  reset(usable ? saved : freshReading());
  /* a duel saved under older rules cannot be continued */
  if (!duelIsCurrent(state.duel)) {
    delete state.duel;
    if (state.phase === "duel") state.phase = "intent";
  }
  if (location.hash === "#duel" && state.phase !== "duel") {
    state.back = state.phase;
    if (!state.duel || state.duel.over) startDuel();
    state.phase = "duel";
  }
  coins();
  initReading();
  initDuel();
  initModes();
  initMotes();
  render();
  window.claude?.hot?.snapshot?.(() => state);
}

if (window.claude?.hot?.ready) window.claude.hot.ready(start);
else start(window.claude?.hot?.data ?? {});
