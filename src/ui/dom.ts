/** Small DOM helpers shared by the screens. */

/** The element with this id. The page's markup is fixed, so it is always there. */
export const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;

/** The button a click landed on, if any. */
export const clickedButton = (e: Event): HTMLElement | null => (e.target as HTMLElement).closest<HTMLElement>("button");

const ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
export const esc = (s: unknown): string => String(s).replace(/[&<>"]/g, (c) => ENTITIES[c]);

/** True when the viewer asked for reduced motion. */
export const calm: boolean = matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Web Animations wrapper that resolves when done, and at once under reduced motion. */
export function anim(el: Element, frames: Keyframe[], options?: KeyframeAnimationOptions): Promise<unknown> {
  if (calm) return Promise.resolve();
  return el.animate(frames, { duration: 700, easing: "ease-in-out", ...options }).finished.catch(() => {});
}

const COIN_KEY = "wagon-coins";

/** Add n coins to the brass bowl (kept in this browser) and show the total. */
export function coins(n = 0): number {
  let total = 0;
  try {
    total = parseInt(localStorage.getItem(COIN_KEY) || "0", 10) || 0;
  } catch {
    /* storage may be unavailable */
  }
  if (n) {
    total += n;
    try {
      localStorage.setItem(COIN_KEY, String(total));
    } catch {
      /* storage may be unavailable */
    }
  }
  $("coins").textContent = String(total);
  return total;
}
