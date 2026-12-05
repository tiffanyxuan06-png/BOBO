// Share cards drawn in the browser (PRD F11 / F14). The memorial card is here (prompt 4-C); the Life Replay
// cards (prompt 4-E) reuse drawFooter() and shareCard(). Colours and fonts come from the shared tokens file.
// Cards carry no user ids. The footer has the short link and QR from APP_PUBLIC_URL (prompt 4-E), with a
// clearly marked placeholder until the final Santai publish link exists.
import { assets } from "../assets.js";
import { config } from "../config.js";
import { copy } from "../copy.js";
import { footerUrl } from "../replay_rules.js";
import { emoteSrc, TINTS as TINT_IDS } from "../pet.js";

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
 * No user ids. `assets` comes from loadFooterAssets(). `placeholder`: while there is no link, still draw the marked
 * placeholder QR and link (the memorial card, left as it was for now).
 */
export function drawFooter(ctx, w, h, assets = null, { placeholder = false } = {}) {
  const { pad, qr: qrSize, footer } = config.card;
  ctx.fillStyle = token("--color-primary-soft");
  ctx.fillRect(0, h - footer, w, footer);
  // Life Replay and recap cards: no link yet → no QR box and no link line (yj, 5 Dec 2026).
  const hasLink = placeholder || Boolean(assets?.url);
  if (hasLink) drawQr(ctx, assets, w - pad - qrSize, h - 220, qrSize);
  const textWidth = hasLink ? w - 3 * pad - qrSize : w - 2 * pad;
  ctx.fillStyle = token("--color-ink");
  ctx.font = `700 44px ${token("--font-heading")}`;
  ctx.fillText(copy.card.meet, pad, h - 180);
  ctx.font = `400 26px ${token("--font-body")}`;
  wrap(ctx, copy.card.intro, textWidth).slice(0, 3).forEach((line, i) => ctx.fillText(line, pad, h - 132 + i * 34));
  if (!hasLink) return;
  ctx.fillStyle = token("--color-muted");
  ctx.font = `400 24px ${token("--font-body")}`;
  ctx.fillText(footerUrl(assets?.url ?? null), pad, h - 26);
}

// ---------- Memorial card (PRD F14 / F11; S22 Share memorial card) ----------
//
// Made for the BOBO it remembers: its garden with the R.I.P. stone, the BOBO itself resting on the stone in its
// own colour, the flowers it was given planted on the lawn (the first 8, as in the garden), then "In memory of
// {name}", its dates and days, and the flower count. Never the cause (PRD F14).

/** The garden picture and the BOBO's resting face for the card (loaded once each). */
export async function loadMemorialCardArt() {
  const [garden, pet] = await Promise.all([loadEmote(assets.memorialScene.src), loadEmote(emoteSrc(config.card.memorialPetEmote))]);
  return { garden, pet };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// A pixel flower from assets.flower drawn at (x, y) = its bottom centre, `cell` px per pixel.
function drawBloom(ctx, x, y, cell, colourVar) {
  const f = assets.flower.bloom;
  ctx.save();
  ctx.translate(Math.round(x - 4.5 * cell), Math.round(y - 12 * cell));
  ctx.scale(cell, cell);
  for (const [d, fill] of [[f.stem, "--color-bloom-stem"], [f.outline, "--color-canvas-ink"], [f.petals, colourVar], [f.centre, "--color-bloom-centre"]]) {
    ctx.fillStyle = token(fill);
    ctx.fill(new Path2D(d));
  }
  ctx.restore();
}

/** The memorial card (1080 × 1080). `data` comes from memorial_rules.cardData(); `art` from loadMemorialCardArt(). */
export function drawMemorialCard(data, footer = null, art = {}) {
  const { w, h } = config.card.memorial;
  const m = config.card.memorialLayout;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = token("--color-bg");
  ctx.fillRect(0, 0, w, h);

  // The garden: cover-cropped around the stone, in a rounded frame with the ink border and pixel shadow.
  const box = { x: m.pad, y: m.pad, w: w - 2 * m.pad, h: m.sceneH };
  ctx.fillStyle = token("--color-canvas-ink");
  roundRect(ctx, box.x, box.y + m.shadow, box.w, box.h, m.radius);
  ctx.fill();
  ctx.save();
  roundRect(ctx, box.x, box.y, box.w, box.h, m.radius);
  ctx.clip();
  ctx.fillStyle = token("--color-success-soft");
  ctx.fillRect(box.x, box.y, box.w, box.h);
  const g = art.garden;
  if (g) {
    ctx.imageSmoothingEnabled = false; // pixel art stays pixelated
    const iw = g.naturalWidth || g.width, ih = g.naturalHeight || g.height;
    const sw = iw, sh = Math.min(ih, (iw * box.h) / box.w);
    const sy = Math.max(0, Math.min(ih - sh, ih * (m.focusY / 100) - sh / 2));
    ctx.drawImage(g, 0, sy, sw, sh, box.x, box.y, box.w, box.h);
    const scale = box.w / sw;
    const at = (px, py) => [box.x + (px / 100) * iw * scale, box.y + ((py / 100) * ih - sy) * scale];
    // The flowers it was given, on the lawn spots the garden uses (the first 8).
    const spots = config.memorialScene.lawn.spots;
    const cell = (iw * scale * 0.086) / 9;
    for (let i = 0; i < Math.min(data.flowers, spots.length); i++) {
      const [fx, fy] = at(spots[i].x, spots[i].y);
      drawBloom(ctx, fx, fy, cell, `--color-bloom-${(i % 8) + 1}`);
    }
    // The BOBO resting on the stone, in its own colour.
    if (art.pet) {
      const [px, py] = at(assets.memorialScene.stone.x, assets.memorialScene.stone.y);
      const size = m.petSize;
      const tint = TINT_IDS.indexOf(data.colour);
      if (tint >= 0) ctx.filter = `hue-rotate(${token(`--tint-${tint + 1}`) || "0deg"})`;
      ctx.drawImage(art.pet, px - size / 2, py - size / 2, size, size);
      ctx.filter = "none";
    }
  }
  ctx.restore();
  ctx.strokeStyle = token("--color-canvas-ink");
  ctx.lineWidth = m.border;
  roundRect(ctx, box.x, box.y, box.w, box.h, m.radius);
  ctx.stroke();

  // The words, centred under the garden.
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  let y = box.y + box.h + m.shadow + m.titleGap;
  ctx.fillStyle = token("--color-canvas-ink");
  ctx.font = `700 ${m.title}px ${token("--font-heading")}`;
  ctx.fillText(copy.memorial.inMemory(data.name), w / 2, y);
  y += m.lineGap;
  ctx.fillStyle = token("--color-muted");
  ctx.font = `600 ${m.body}px ${token("--font-body")}`;
  ctx.fillText(copy.memorial.lifeLine(data.span, data.days ?? 0, null), w / 2, y);
  y += m.lineGap;
  ctx.fillStyle = token("--color-primary");
  ctx.font = `800 ${m.body}px ${token("--font-body")}`;
  const count = copy.card.flowersGiven(data.flowers);
  const tw = ctx.measureText(count).width;
  const icon = m.body * 1.1;
  drawBloom(ctx, w / 2 - tw / 2 - icon * 0.45, y + m.body * 0.18, icon / 12, "--color-bloom-1");
  ctx.fillText(count, w / 2 + icon * 0.45, y);
  ctx.textAlign = "left";
  drawFooter(ctx, w, h, footer, { placeholder: true });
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
  const L = config.card.replay[format] ?? config.card.replay.story;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  // Sunrise (yj, 5 Dec 2026): honey → apricot sky, a peach sun behind BOBO, the words in a cream box.
  // Different from the recap's peach → honey so the two cards are easy to tell apart.
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, token("--color-honey"));
  bg.addColorStop(1, token("--color-primary-soft"));
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  const { pad, footer } = config.card;
  const bottom = h - footer - L.gap;

  // The label chip at the top
  ctx.font = `600 ${L.chip}px ${token("--font-pixel")}`;
  const chipW = ctx.measureText(copy.replay.cardLabel).width + 2 * L.chipPad;
  pixelBox(ctx, (w - chipW) / 2, L.top, chipW, L.chipH, { radius: L.chipRadius, border: L.border / 2, shadow: L.border / 2, fill: token("--color-white") });
  ctx.fillStyle = token("--color-canvas-rust");
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(copy.replay.cardLabel, w / 2, L.top + L.chipH / 2);
  ctx.textBaseline = "alphabetic";
  let y = L.top + L.chipH + L.gap;

  // The words, measured first so the cream box fits them
  const inner = w - 2 * pad - 2 * L.boxPad;
  const rows = lines.flatMap((line) => {
    const [weight, px, font] = SIZES[line.size] ?? SIZES.body;
    const size = Math.round(px * L.text);
    ctx.font = `${weight} ${size}px ${token(font)}`;
    return wrap(ctx, line.text, inner).map((part) => ({ part, size, font: ctx.font }));
  });
  const textH = rows.reduce((a, r) => a + r.size + L.lineGap, 0);
  const boxH = Math.min(textH + 2 * L.boxPad, bottom - y);

  if (hero) {
    const free = bottom - y - boxH - L.gap; // space left for the sun and BOBO
    const size = Math.min(L.hero, free * 0.8);
    const cx = w / 2;
    const cy = y + free / 2;
    ctx.fillStyle = token("--color-peach-2");
    ctx.beginPath();
    ctx.arc(cx, cy, Math.min(free / 2, size * L.sunOuter), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = token("--color-peach");
    ctx.beginPath();
    ctx.arc(cx, cy, size * L.sunInner, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.imageSmoothingEnabled = false; // pixel art stays pixelated (PRD F02)
    const i = TINT_IDS.indexOf(colour);
    if (i >= 0) ctx.filter = `hue-rotate(${token(`--tint-${i + 1}`) || "0deg"})`;
    ctx.drawImage(hero, cx - size / 2, cy - size / 2, size, size);
    ctx.restore();
    y += free + L.gap;
  } else {
    y += (bottom - y - boxH) / 2; // no BOBO: the box sits in the middle
  }

  pixelBox(ctx, pad, y, w - 2 * pad, boxH, { radius: L.radius, border: L.border, shadow: L.border, fill: token("--color-canvas-cream") });
  ctx.fillStyle = token("--color-ink");
  let ty = y + L.boxPad;
  for (const r of rows) {
    if (ty + r.size > y + boxH) break; // never spill out of the box
    ty += r.size;
    ctx.font = r.font;
    ctx.fillText(r.part, w / 2, ty);
    ty += L.lineGap;
  }
  ctx.textAlign = "left";
  drawFooter(ctx, w, h, assets);
  return canvas;
}

// ---------- Saved recap picture (S13 "Save recap"): the slide on screen, drawn from the same blocks ----------
//
// recap_rules.recapSlideBlocks() describes the slide; the screen (recap.js) and this picture both draw from it,
// so the picture always matches the slide. Same look as the canvas Recap board: the peach → honey background,
// BOBO's face, the pixel heading, the mood strip, the memory cards and the number tiles; then the share footer.

/** BOBO's faces for a slide (from recap_rules.recapSlideEmotes), loaded once each. */
export async function loadRecapFaces(emotes) {
  const faces = new Map();
  await Promise.all(emotes.map(async (n) => faces.set(n, await loadEmote(emoteSrc(n)))));
  return faces;
}

function drawFace(ctx, img, x, y, size, colour) {
  if (!img) return;
  ctx.save();
  ctx.imageSmoothingEnabled = false; // pixel art stays pixelated (PRD F02)
  const i = TINT_IDS.indexOf(colour);
  if (i >= 0) ctx.filter = `hue-rotate(${token(`--tint-${i + 1}`) || "0deg"})`;
  ctx.drawImage(img, x, y, size, size);
  ctx.restore();
}

// A rounded box with the ink border and an optional pixel drop shadow (the canvas card look).
function pixelBox(ctx, x, y, w, h, { radius, border, shadow = 0, fill }) {
  if (shadow) {
    ctx.fillStyle = token("--color-canvas-ink");
    roundRect(ctx, x, y + shadow, w, h, radius);
    ctx.fill();
  }
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, radius);
  ctx.fill();
  ctx.strokeStyle = token("--color-canvas-ink");
  ctx.lineWidth = border;
  roundRect(ctx, x, y, w, h, radius);
  ctx.stroke();
}

const RECAP_TEXT = {
  label: (L) => ({ font: `600 ${L.text.label}px ${token("--font-pixel")}`, size: L.text.label, colour: token("--color-canvas-rust") }),
  title: (L) => ({ font: `700 ${L.text.title}px ${token("--font-heading")}`, size: L.text.title, colour: token("--color-ink") }),
  muted: (L) => ({ font: `600 ${L.text.muted}px ${token("--font-body")}`, size: L.text.muted, colour: token("--color-muted") }),
};

/** Measure (and, with draw = true, paint) one block centred at the top `y`; returns its height. */
function recapBlock(ctx, b, y, w, L, faces, colour, draw) {
  const inner = w - 2 * L.pad;
  if (b.type === "pet") {
    const size = L.pet[b.size] ?? L.pet.medium;
    if (draw) drawFace(ctx, faces.get(b.emote), (w - size) / 2, y, size, colour);
    return size;
  }
  if (RECAP_TEXT[b.type]) {
    const st = RECAP_TEXT[b.type](L);
    ctx.font = st.font;
    const lines = wrap(ctx, b.text, inner);
    const step = st.size + L.text.lineGap;
    if (draw) {
      ctx.fillStyle = st.colour;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      lines.forEach((line, i) => ctx.fillText(line, w / 2, y + i * step));
    }
    return lines.length * step - L.text.lineGap;
  }
  if (b.type === "strip") {
    const S = L.strip;
    const n = b.days.length;
    const rowW = n * S.tile + (n - 1) * S.gap;
    const h = S.tile + S.letterGap + S.letter;
    if (draw) {
      b.days.forEach((d, i) => {
        const x = (w - rowW) / 2 + i * (S.tile + S.gap);
        if (d.mood) {
          pixelBox(ctx, x, y, S.tile, S.tile, { radius: S.radius, border: S.border, fill: token(`--color-blob-${d.mood}`) });
          const face = S.tile * S.face;
          drawFace(ctx, faces.get(d.emote), x + (S.tile - face) / 2, y + (S.tile - face) / 2, face, colour);
        } else {
          ctx.save();
          ctx.setLineDash(S.dash);
          ctx.strokeStyle = token("--color-canvas-dash");
          ctx.lineWidth = S.border;
          roundRect(ctx, x + S.border / 2, y + S.border / 2, S.tile - S.border, S.tile - S.border, S.radius);
          ctx.stroke();
          ctx.restore();
        }
        ctx.fillStyle = token("--color-ink");
        ctx.font = `700 ${S.letter}px ${token("--font-body")}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(d.letter, x + S.tile / 2, y + S.tile + S.letterGap);
      });
    }
    return h;
  }
  if (b.type === "memories") {
    const M = L.memory;
    const h = b.items.length * (M.h + M.shadow) + (b.items.length - 1) * M.gap;
    if (draw) {
      b.items.forEach((m, i) => {
        const top = y + i * (M.h + M.shadow + M.gap);
        pixelBox(ctx, L.pad, top, inner, M.h, { radius: M.radius, border: M.border, shadow: M.shadow, fill: token("--color-canvas-cream") });
        const bx = L.pad + M.inset, by = top + (M.h - M.blob) / 2;
        pixelBox(ctx, bx, by, M.blob, M.blob, { radius: M.radius / 2, border: M.border, fill: m.mood ? token(`--color-blob-${m.mood}`) : token("--color-canvas-track") });
        if (m.emote != null) drawFace(ctx, faces.get(m.emote), bx + (M.blob * (1 - M.face)) / 2, by + (M.blob * (1 - M.face)) / 2, M.blob * M.face, colour);
        const tx = bx + M.blob + M.inset, tw = L.pad + inner - M.inset - tx;
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillStyle = token("--color-ink");
        ctx.font = `800 ${M.title}px ${token("--font-body")}`;
        ctx.fillText(wrap(ctx, m.title, tw)[0] ?? "", tx, top + M.h / 2 - M.title);
        ctx.fillStyle = token("--color-muted");
        ctx.font = `600 ${M.line}px ${token("--font-body")}`;
        ctx.fillText(wrap(ctx, m.line, tw)[0] ?? "", tx, top + M.h / 2 + M.line * 0.25);
      });
    }
    return h;
  }
  if (b.type === "stats") {
    const T = L.stat;
    const n = b.items.length;
    const tile = (inner - (n - 1) * T.gap) / n;
    if (draw) {
      b.items.forEach((x, i) => {
        const left = L.pad + i * (tile + T.gap);
        pixelBox(ctx, left, y, tile, T.h, { radius: T.radius, border: T.border, fill: token("--color-canvas-cream") });
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillStyle = token("--color-ink");
        ctx.font = `600 ${T.value}px ${token("--font-pixel")}`;
        ctx.fillText(x.value, left + tile / 2, y + T.h / 2 - T.value * 0.85);
        ctx.fillStyle = token("--color-muted");
        ctx.font = `600 ${T.label}px ${token("--font-body")}`;
        ctx.fillText(wrap(ctx, x.label, tile - T.border * 4)[0] ?? "", left + tile / 2, y + T.h / 2 + T.label * 0.45);
      });
    }
    return T.h;
  }
  return 0;
}

/**
 * The saved recap picture. `blocks` from recap_rules.recapSlideBlocks(); `faces` from loadRecapFaces();
 * `footer` from loadFooterAssets(). The blocks are centred in the space above the footer, like the slide.
 */
export async function drawRecapCard({ blocks, colour, faces, footer }) {
  const L = config.card.recap;
  const { w, h } = FORMATS[L.format];
  await document.fonts?.ready; // the pixel heading font must be loaded before it is drawn
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, token("--color-peach-2"));
  bg.addColorStop(1, token("--color-honey"));
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  const area = h - config.card.footer;
  const heights = blocks.map((b) => recapBlock(ctx, b, 0, w, L, faces, colour, false));
  const total = heights.reduce((a, b) => a + b, 0) + L.gap * Math.max(0, blocks.length - 1);
  let y = Math.max(L.cornerGap, (area - total) / 2);
  blocks.forEach((b, i) => {
    recapBlock(ctx, b, y, w, L, faces, colour, true);
    y += heights[i] + L.gap;
  });
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  drawFooter(ctx, w, h, footer);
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
