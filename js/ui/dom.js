/** Small DOM helpers shared by the screens. */
export const $ = (id) => document.getElementById(id);

const ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ENTITIES[c]);

/** True when the viewer asked for reduced motion. */
export const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Web Animations wrapper that resolves when done, and at once under reduced motion. */
export function anim(el, frames, options) {
  if (calm) return Promise.resolve();
  return el.animate(frames, { duration: 700, easing: "ease-in-out", ...options }).finished.catch(() => {});
}

const COIN_KEY = "wagon-coins";

/** Add n coins to the brass bowl (kept in this browser) and show the total. */
export function coins(n = 0) {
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
  $("coins").textContent = total;
  return total;
}
