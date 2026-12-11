/** Shows the section for the current phase and calls the screen that draws it. */
import { state } from "../state.ts";
import { $, calm } from "./dom.ts";
import type { Phase } from "../types.ts";

export const READING_STEPS: Phase[] = ["intent", "shuffle", "pick", "read"];
const renderers: Partial<Record<Phase, () => void>> = {};

/** A screen registers the function that draws its phase. */
export function register(phase: Phase, draw: () => void): void {
  renderers[phase] = draw;
}

export function render(): void {
  READING_STEPS.forEach((p) => {
    $("p-" + p).hidden = state.phase !== p;
  });
  const duel = state.phase === "duel";
  $("p-duel").hidden = !duel;
  $("steps").hidden = duel;
  $("modeDuel").setAttribute("aria-pressed", String(duel));
  $("modeRead").setAttribute("aria-pressed", String(!duel));
  const at = READING_STEPS.indexOf(state.phase);
  Array.from($("steps").children).forEach((li, i) => {
    li.className = i === at ? "on" : i < at ? "done" : "";
    if (i === at) li.setAttribute("aria-current", "step");
    else li.removeAttribute("aria-current");
  });
  renderers[state.phase]?.();
}

/** Move to a phase and bring the top of the table into view. */
export function go(phase: Phase): void {
  state.phase = phase;
  render();
  $("steps").scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
}
