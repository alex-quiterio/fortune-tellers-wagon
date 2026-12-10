/** Shows the section for the current phase and calls the screen that draws it. */
import { state } from "../state.js";
import { $, calm } from "./dom.js";

export const READING_STEPS = ["intent", "shuffle", "pick", "read"];
const renderers = {};

/** A screen registers the function that draws its phase. */
export function register(phase, draw) {
  renderers[phase] = draw;
}

export function render() {
  READING_STEPS.forEach((p) => {
    $("p-" + p).hidden = state.phase !== p;
  });
  const duel = state.phase === "duel";
  $("p-duel").hidden = !duel;
  $("steps").hidden = duel;
  $("modeDuel").setAttribute("aria-pressed", duel);
  $("modeRead").setAttribute("aria-pressed", !duel);
  const at = READING_STEPS.indexOf(state.phase);
  [...$("steps").children].forEach((li, i) => {
    li.className = i === at ? "on" : i < at ? "done" : "";
    if (i === at) li.setAttribute("aria-current", "step");
    else li.removeAttribute("aria-current");
  });
  renderers[state.phase]();
}

/** Move to a phase and bring the top of the table into view. */
export function go(phase) {
  state.phase = phase;
  render();
  $("steps").scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
}
