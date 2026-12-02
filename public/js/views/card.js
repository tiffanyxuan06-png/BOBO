// Share cards drawn in the browser (PRD F11 / F14). The memorial card is here (prompt 4-C); the Life Replay
// cards (prompt 4-E) reuse drawFooter() and shareCard(). Colours and fonts come from the shared tokens file.
// Cards carry no user ids. The footer has the short link and QR from APP_PUBLIC_URL (prompt 4-E), with a
// clearly marked placeholder until the final Santai publish link exists.
import { assets } from "../assets.js";
import { config } from "../config.js";
import { copy } from "../copy.js";
import { footerUrl } from "../replay_rules.js";
import { TINTS as TINT_IDS } from "../pet.js";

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

// ---------- footer link + QR (PRD F11; TRD §11: "a static PNG generated once from APP_PUBLIC_URL") ----------
//
// The team generates public/img/qr.png once the final Santai link exists and sets APP_PUBLIC_URL. Until both
// exist, the card shows a clearly marked placeholder box and "Link coming soon (placeholder)".
let footerAssets = null;
export function loadFooterAssets() {
  footerAssets ??= (async () => {
    const info = await fetch("/api/app-info").then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
    const url = info.app_url ?? null;
    const qr = url
      ? await new Promise((resolve) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = () => resolve(null);
          img.src = assets.qr.src;
        })
      : null;
    return { url, qr };
  })();
  return footerAssets;
}

function drawQr(ctx, assets, x, y, size) {
  if (assets?.qr) {
    ctx.imageSmoothingEnabled = false; // keep the QR modules sharp
    ctx.drawImage(assets.qr, x, y, size, size);
    return;
  }
  // Placeholder (PRD F11: "clearly marked placeholder until it exists").
  ctx.save();
  ctx.strokeStyle = token("--color-muted");
  ctx.setLineDash([10, 8]);
  ctx.lineWidth = 4;
  ctx.strokeRect(x + 2, y + 2, size - 4, size - 4);
  ctx.fillStyle = token("--color-muted");
  ctx.font = `700 30px ${token("--font-body")}`;
  ctx.textAlign = "center";
  ctx.fillText(copy.card.qr, x + size / 2, y + size / 2 - 6);
  ctx.font = `400 22px ${token("--font-body")}`;
  ctx.fillText(copy.card.qrPlaceholder, x + size / 2, y + size / 2 + 26);
  ctx.restore();
}

/**
 * The footer on every card (PRD F11): "Meet your own BOBO", the one-line intro, the short link and the QR.
 * No user ids. `assets` comes from loadFooterAssets().
 */
export function drawFooter(ctx, w, h, assets = null) {
  const { pad, qr: qrSize, footer } = config.card;
  ctx.fillStyle = token("--color-primary-soft");
  ctx.fillRect(0, h - footer, w, footer);
  drawQr(ctx, assets, w - pad - qrSize, h - 220, qrSize);
  const textWidth = w - 3 * pad - qrSize;
  ctx.fillStyle = token("--color-ink");
  ctx.font = `700 44px ${token("--font-heading")}`;
  ctx.fillText(copy.card.meet, pad, h - 180);
  ctx.font = `400 26px ${token("--font-body")}`;
  wrap(ctx, copy.card.intro, textWidth).slice(0, 3).forEach((line, i) => ctx.fillText(line, pad, h - 132 + i * 34));
  ctx.fillStyle = token("--color-muted");
  ctx.font = `400 24px ${token("--font-body")}`;
  ctx.fillText(footerUrl(assets?.url ?? null), pad, h - 26);
}

/** The memorial card (1080 × 1080): name, life span, room items, flowers. Never the cause (PRD F14). */
export function drawMemorialCard(lines, assets = null) {
  const { w, h } = config.card.memorial;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = token("--color-surface");
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = token("--color-ink");
  ctx.textBaseline = "alphabetic";
  ctx.font = `400 120px ${token("--font-body")}`;
  ctx.fillText(copy.card.tomb, 72, 220);
  const [name, span, ...rest] = lines;
  ctx.font = `700 72px ${token("--font-heading")}`;
  ctx.fillText(name, 72, 340);
  ctx.fillStyle = token("--color-muted");
  ctx.font = `400 36px ${token("--font-body")}`;
  ctx.fillText(span, 72, 400);
  ctx.fillStyle = token("--color-ink");
  ctx.font = `400 40px ${token("--font-body")}`;
  rest.forEach((line, i) => ctx.fillText(line, 72, 500 + i * 60));
  drawFooter(ctx, w, h, assets);
  return canvas;
}

// ---------- Life Replay cards (prompt 4-E; PRD F11): 9:16 1080 × 1920 or 1:1 1080 × 1080 ----------

export const FORMATS = config.card.formats;

/** BOBO's emote PNG for the card hero (loaded once). */
const emoteCache = new Map();
export function loadEmote(src) {
  if (!emoteCache.has(src)) {
    emoteCache.set(src, new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    }));
  }
  return emoteCache.get(src);
}

const SIZES = { title: [700, 76, "--font-heading"], big: [700, 52, "--font-body"], body: [400, 40, "--font-body"], small: [400, 30, "--font-body"] };

/**
 * One Replay slide on a canvas. `lines` comes from replay_rules.cardLines(), which already left out every
 * hidden stat, so nothing hidden can be drawn. The pet is the hero: pixelated, in its unlocked colour.
 */
export function drawReplayCard({ lines, format, hero, colour, assets }) {
  const { w, h } = FORMATS[format] ?? FORMATS.story;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = token("--color-surface");
  ctx.fillRect(0, 0, w, h);
  const { pad, footer } = config.card;
  const heroSize = format === "square" ? 300 : 560;
  let y = format === "square" ? 60 : 140;
  if (hero) {
    ctx.save();
    ctx.imageSmoothingEnabled = false; // pixel art stays pixelated (PRD F02)
    const i = TINT_IDS.indexOf(colour);
    if (i >= 0) ctx.filter = `hue-rotate(${token(`--tint-${i + 1}`) || "0deg"})`;
    ctx.drawImage(hero, (w - heroSize) / 2, y, heroSize, heroSize);
    ctx.restore();
    y += heroSize + (format === "square" ? 40 : 80);
  }
  const bottom = h - footer - 40; // keep clear of the footer
  ctx.fillStyle = token("--color-ink");
  ctx.textAlign = "center";
  for (const line of lines) {
    const [weight, px, font] = SIZES[line.size] ?? SIZES.body;
    const size = format === "square" ? Math.round(px * 0.8) : px;
    ctx.font = `${weight} ${size}px ${token(font)}`;
    for (const part of wrap(ctx, line.text, w - 2 * pad)) {
      if (y + size > bottom) break; // never overlap the footer
      y += size + 18;
      ctx.fillText(part, w / 2, y);
    }
  }
  ctx.textAlign = "left";
  drawFooter(ctx, w, h, assets);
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
      await navigator.share({ files: [file], title: copy.card.meet });
      return "shared";
    } catch (err) {
      if (err?.name === "AbortError") throw err; // they closed the share sheet: nothing else to do
    }
  }
  saveBlob(blob, filename);
  return "downloaded";
}

function saveBlob(blob, filename) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), config.blobUrlMs);
}

/** Download PNG (App Flow S13 "Download"): always a file, never the share sheet. */
export async function downloadCard(canvas, filename) {
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  saveBlob(blob, filename);
  return "downloaded";
}
