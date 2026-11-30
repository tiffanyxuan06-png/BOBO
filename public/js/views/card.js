// Share cards drawn in the browser (PRD F11 / F14). The memorial card is here (prompt 4-C); the Life Replay
// cards (prompt 4-E) reuse drawFooter() and shareCard(). Colours and fonts come from the shared tokens file.
// Cards carry no user ids. The footer link is a placeholder until the final Santai publish link exists
// (4-E adds the QR from APP_PUBLIC_URL).
import { CARD_FOOTER } from "../memorial_rules.js";

const token = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

function wrap(ctx, text, maxWidth) {
  const words = text.split(" ");
  const lines = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** The footer on every card (PRD F11): "Meet your own BOBO", the one-line intro and a short link. */
export function drawFooter(ctx, w, h) {
  const pad = 72;
  ctx.fillStyle = token("--color-primary-soft");
  ctx.fillRect(0, h - 260, w, 260);
  ctx.fillStyle = token("--color-ink");
  ctx.font = `700 44px ${token("--font-heading")}`;
  ctx.fillText(CARD_FOOTER.meet, pad, h - 180);
  ctx.font = `400 28px ${token("--font-body")}`;
  wrap(ctx, CARD_FOOTER.intro, w - 2 * pad).forEach((line, i) => ctx.fillText(line, pad, h - 130 + i * 36));
  ctx.fillStyle = token("--color-muted");
  ctx.font = `400 24px ${token("--font-body")}`;
  ctx.fillText(`${location.host} (link placeholder)`, pad, h - 34);
}

/** The memorial card (1080 × 1080): name, life span, room items, flowers. Never the cause (PRD F14). */
export function drawMemorialCard(lines) {
  const w = 1080;
  const h = 1080;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = token("--color-surface");
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = token("--color-ink");
  ctx.textBaseline = "alphabetic";
  ctx.font = `400 120px ${token("--font-body")}`;
  ctx.fillText("🪦", 72, 220);
  const [name, span, ...rest] = lines;
  ctx.font = `700 72px ${token("--font-heading")}`;
  ctx.fillText(name, 72, 340);
  ctx.fillStyle = token("--color-muted");
  ctx.font = `400 36px ${token("--font-body")}`;
  ctx.fillText(span, 72, 400);
  ctx.fillStyle = token("--color-ink");
  ctx.font = `400 40px ${token("--font-body")}`;
  rest.forEach((line, i) => ctx.fillText(line, 72, 500 + i * 60));
  drawFooter(ctx, w, h);
  return canvas;
}

/**
 * Share the PNG with the phone's share sheet when it can take files; otherwise download it (App Flow §4
 * "No share sheet → Share downloads the PNG instead"). A share sheet that refuses (e.g. no share target on a
 * desktop) also falls back to the download; only the person cancelling (AbortError) stops it.
 */
export async function shareCard(canvas, filename) {
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  const file = new File([blob], filename, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: CARD_FOOTER.meet });
      return "shared";
    } catch (err) {
      if (err?.name === "AbortError") throw err; // they closed the share sheet: nothing else to do
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  return "downloaded";
}
