/** Draws the finished reading as one picture, then shares it or saves it. */
import { CARDS } from "../data/cards.ts";
import { SPREADS, CX, CY, RATIO } from "../data/spreads.ts";
import { summaryLines } from "../core/reading.ts";
import { numberReading } from "../core/numerology.ts";
import { state } from "../state.ts";

const W = 1080;
const MARGIN = 72;
const GOLD = "#e0c27a";
const CREAM = "#f3ead6";
const FACE = '"IM Fell English", Georgia, serif';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((done, fail) => {
    const img = new Image();
    img.onload = () => done(img);
    img.onerror = () => fail(new Error(`could not load ${src}`));
    img.src = src;
  });
}

/** Break text into lines no wider than max, at the context's current font. */
function wrap(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > max) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** Centred capitals with wide spacing, drawn letter by letter so it works in every browser. */
function spaced(ctx: CanvasRenderingContext2D, text: string, cx: number, y: number, gap: number): void {
  const letters = Array.from(text.toUpperCase());
  const widths = letters.map((ch) => ctx.measureText(ch).width);
  let x = cx - (widths.reduce((a, b) => a + b, 0) + gap * (letters.length - 1)) / 2;
  ctx.textAlign = "left";
  letters.forEach((ch, i) => {
    ctx.fillText(ch, x, y);
    x += widths[i] + gap;
  });
  ctx.textAlign = "center";
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function night(ctx: CanvasRenderingContext2D, h: number): void {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#1d1640");
  sky.addColorStop(0.5, "#120d29");
  sky.addColorStop(1, "#0b0a1c");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, h);
  const glow = ctx.createRadialGradient(W / 2, -80, 0, W / 2, -80, 760);
  glow.addColorStop(0, "rgba(140,110,230,.42)");
  glow.addColorStop(1, "rgba(140,110,230,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, 760);
  for (let i = 0; i < Math.round(h / 9); i++) {
    ctx.fillStyle = `rgba(255,250,235,${(0.15 + Math.random() * 0.55).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(Math.random() * W, Math.random() * h, Math.random() * 1.5 + 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function moons(ctx: CanvasRenderingContext2D, cx: number, y: number): void {
  const r = 11;
  ctx.strokeStyle = ctx.fillStyle = GOLD;
  ctx.lineWidth = 1.5;
  [-2, -1, 0, 1, 2].forEach((k) => {
    const x = cx + k * 58;
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    if (Math.abs(k) === 2) return;
    ctx.beginPath();
    if (k === 0) ctx.arc(x, y, r, 0, Math.PI * 2);
    else {
      /* a crescent: the outer half circle, closed by a flatter inner curve */
      ctx.arc(x, y, r, -Math.PI / 2, Math.PI / 2, k > 0);
      ctx.ellipse(x, y, r * 0.55, r, 0, Math.PI / 2, -Math.PI / 2, k < 0);
    }
    ctx.fill();
  });
}

/** One card of the spread, framed in gold, turned if it lies reversed or across. */
function drawCard(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, cw: number, turn: number, n: number): void {
  const ch = cw * RATIO;
  const r = cw * 0.06;
  ctx.save();
  ctx.translate(x + cw / 2, y + ch / 2);
  ctx.rotate(turn);
  ctx.shadowColor = "rgba(0,0,0,.6)";
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 10;
  roundRect(ctx, -cw / 2 - 5, -ch / 2 - 5, cw + 10, ch + 10, r + 4);
  ctx.fillStyle = GOLD;
  ctx.fill();
  ctx.shadowColor = "transparent";
  roundRect(ctx, -cw / 2 - 2, -ch / 2 - 2, cw + 4, ch + 4, r + 2);
  ctx.fillStyle = "#1b1430";
  ctx.fill();
  roundRect(ctx, -cw / 2, -ch / 2, cw, ch, r);
  ctx.clip();
  ctx.drawImage(img, -cw / 2, -ch / 2, cw, ch);
  ctx.restore();
  /* the place number, on the corner */
  const b = Math.max(15, cw * 0.09);
  ctx.beginPath();
  ctx.arc(x + 2, y + 2, b, 0, Math.PI * 2);
  ctx.fillStyle = GOLD;
  ctx.fill();
  ctx.fillStyle = "#1b1430";
  ctx.font = `${Math.round(b * 1.15)}px ${FACE}`;
  ctx.textBaseline = "middle";
  ctx.fillText(String(n), x + 2, y + 3);
  ctx.textBaseline = "alphabetic";
}

/** The whole reading on one canvas: question, spread, the places, the teller's last word. */
export async function renderReadingImage(): Promise<HTMLCanvasElement> {
  const spread = SPREADS[state.spread];
  const picks = state.picks;
  const [images] = await Promise.all([
    Promise.all(picks.map((p) => loadImage(CARDS[p.c].img))),
    document.fonts.load(`30px ${FACE}`),
    document.fonts.load(`italic 30px ${FACE}`),
  ]);

  /* draw on a tall sheet, then cut it to the length used */
  const sheet = document.createElement("canvas");
  sheet.width = W;
  sheet.height = 5200;
  const ctx = sheet.getContext("2d")!;
  night(ctx, sheet.height);
  ctx.textAlign = "center";
  const mid = W / 2;
  const inner = W - 2 * MARGIN;

  moons(ctx, mid, 86);
  ctx.fillStyle = GOLD;
  ctx.font = `40px ${FACE}`;
  spaced(ctx, "The Fortune-teller’s Wagon", mid, 170, 9);
  ctx.fillStyle = CREAM;
  ctx.globalAlpha = 0.75;
  ctx.font = `21px ${FACE}`;
  const day = new Date().toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
  spaced(ctx, `${spread.name}  ·  ${day}`, mid, 216, 4);
  ctx.globalAlpha = 1;

  let y = 296;
  ctx.font = `italic 40px ${FACE}`;
  ctx.fillStyle = CREAM;
  const asked = state.intention ? `“${state.intention}”` : "An open question";
  for (const line of wrap(ctx, asked, inner - 60).slice(0, 4)) {
    ctx.fillText(line, mid, y);
    y += 52;
  }
  y += 34;

  /* the spread */
  const mx = Math.max(...spread.pos.map((p) => p[0]));
  const my = Math.max(...spread.pos.map((p) => p[1]));
  const cw = Math.min(picks.length === 1 ? 380 : 250, inner / (mx * CX + 1), 1500 / (my * CY + RATIO));
  const left = mid - ((mx * CX + 1) * cw) / 2;
  const tag = Math.max(13, Math.min(19, cw * 0.085));
  spread.pos.forEach((p, i) => {
    if (p[4]) return;
    const x = left + p[0] * CX * cw;
    const top = y + p[1] * CY * cw;
    drawCard(ctx, images[i], x, top, cw, picks[i].r ? Math.PI : 0, i + 1);
    ctx.font = `${tag}px ${FACE}`;
    ctx.fillStyle = GOLD;
    spaced(ctx, p[2], x + cw / 2, top + cw * RATIO + tag * 1.9, tag * 0.12);
  });
  /* a card laid across another goes on last, on its side */
  spread.pos.forEach((p, i) => {
    if (p[4]) drawCard(ctx, images[i], left + p[0] * CX * cw, y + p[1] * CY * cw, cw, Math.PI / 2 + (picks[i].r ? Math.PI : 0), i + 1);
  });
  y += (my * CY + RATIO) * cw + tag * 1.9 + 64;

  /* the places, in words */
  ctx.textAlign = "left";
  const cols = picks.length > 4 ? 2 : 1;
  const colW = inner / cols;
  const rows = Math.ceil(picks.length / cols);
  const listX = cols === 1 ? mid - 250 : MARGIN;
  picks.forEach((p, i) => {
    const x = listX + Math.floor(i / rows) * colW;
    const ly = y + (i % rows) * 44;
    ctx.font = `26px ${FACE}`;
    ctx.fillStyle = GOLD;
    const place = `${i + 1}. ${spread.pos[i][2]}  `;
    ctx.fillText(place, x, ly);
    const nameX = x + ctx.measureText(place).width + 6;
    ctx.fillStyle = CREAM;
    ctx.font = `italic 26px ${FACE}`;
    ctx.fillText(CARDS[p.c].name + (p.r ? ", reversed" : ""), nameX, ly);
  });
  y += rows * 44 + 30;
  ctx.textAlign = "center";

  /* the teller's last word */
  ctx.strokeStyle = "rgba(224,194,122,.45)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(MARGIN + 160, y);
  ctx.lineTo(W - MARGIN - 160, y);
  ctx.stroke();
  y += 62;
  ctx.fillStyle = GOLD;
  ctx.font = `italic 38px ${FACE}`;
  ctx.fillText("The teller’s last word", mid, y);
  y += 56;
  ctx.fillStyle = CREAM;
  ctx.font = `27px ${FACE}`;
  const numbers = numberReading(picks, state.intention, state.birth);
  for (const para of [...summaryLines(state.spread, picks), numbers.lines[0]]) {
    for (const line of wrap(ctx, para, inner - 40)) {
      ctx.fillText(line, mid, y);
      y += 39;
    }
    y += 16;
  }
  y += 34;
  ctx.globalAlpha = 0.6;
  ctx.font = `18px ${FACE}`;
  spaced(ctx, "The cards advise, you decide", mid, y, 4);
  ctx.globalAlpha = 1;
  y += 64;

  const out = document.createElement("canvas");
  out.width = W;
  out.height = Math.min(sheet.height, Math.round(y));
  out.getContext("2d")!.drawImage(sheet, 0, 0);
  return out;
}

/** Share the picture through the system sheet where there is one; otherwise save it as a file. Returns what happened, in words. */
export async function shareReadingImage(): Promise<string> {
  const canvas = await renderReadingImage();
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"));
  if (!blob) throw new Error("the picture could not be made");
  const file = new File([blob], `tarot-reading-${new Date().toISOString().slice(0, 10)}.png`, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: "A tarot reading" });
      return "Shared.";
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return "";
      /* sharing refused: fall through and save it */
    }
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = file.name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  return "Saved as a picture. Look in your downloads.";
}
