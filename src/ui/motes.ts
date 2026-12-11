/** Candle dust drifting up behind the page. Skipped under reduced motion. */
import { $, calm } from "./dom.ts";

const COUNT = 42;

export function initMotes(): void {
  if (calm) return;
  const canvas = $<HTMLCanvasElement>("motes");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  let W = 0;
  let H = 0;
  const fit = (): void => {
    W = canvas.width = innerWidth;
    H = canvas.height = innerHeight;
  };
  fit();
  addEventListener("resize", fit);
  const motes = Array.from({ length: COUNT }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 0.6 + Math.random() * 1.8,
    speed: 0.00015 + Math.random() * 0.0004,
    phase: Math.random() * 6.28,
  }));
  (function tick(t: number): void {
    ctx.clearRect(0, 0, W, H);
    for (const m of motes) {
      m.y -= m.speed;
      if (m.y < -0.02) m.y = 1.02;
      const alpha = 0.25 + 0.35 * Math.sin(t / 900 + m.phase);
      ctx.fillStyle = `rgba(240,196,110,${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc((m.x + Math.sin(t / 4000 + m.phase) * 0.012) * W, m.y * H, m.r, 0, 6.28);
      ctx.fill();
    }
    requestAnimationFrame(tick);
  })(0);
}
