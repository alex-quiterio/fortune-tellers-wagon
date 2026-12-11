/** The "Deeper into the card" panel, shared by the reading and the card book. */
import { cardLore } from "../core/numerology.ts";

const capital = (s: string): string => s[0].toUpperCase() + s.slice(1);

/** Number, stars, light and shadow, symbols and a question for card c. */
export function loreHtml(c: number, reversed: boolean): string {
  const lore = cardLore(c);
  const row = (label: string, text: string | null): string => (text ? `<div><dt>${label}</dt><dd>${text}</dd></div>` : "");
  return `<details class="deep" open><summary>Deeper into the card</summary>
    <dl>${row("Number", lore.number)}${row("Stars", capital(lore.stars))}${row("In the light", lore.light && capital(lore.light))}${row("In shadow", lore.shadow && capital(lore.shadow))}</dl>
    <p>${lore.deep}</p>
    ${lore.picture ? `<p><b>In the picture.</b> ${lore.picture}</p>` : ""}
    <dl class="life">${row("In love", lore.love)}${row("In work", lore.work)}${row("Advice", lore.advice)}</dl>
    ${reversed ? `<p class="ask">Reversed, a card's force turns inward, runs late or is overdone. Read its shadow side first.</p>` : ""}
    <p class="askq">${lore.ask}</p></details>`;
}
