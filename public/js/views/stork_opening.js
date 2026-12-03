// The 9 s stork opening (S2; App Flow Journey 1 step 5; PRD F02), shared by S2 after sign-up and by the S25 tutorial
// replay from Settings. It follows the approved Q7 story and the STORK_ASSET_SPEC S-2 storyboard, ported from the
// teammate's first_run_preview_v5 (yj, 3 Dec 2026). Pictures and words only: no API, no store, nothing saved.
// Skip ends it at once; reduced motion shows the last frame still; the last frame holds until the person taps.
import { assets } from "../assets.js";
import { config } from "../config.js";
import { copy } from "../copy.js";
import { el } from "../dom.js";
import { emoteAlt, emoteSrc } from "../pet.js";

// The 9 s opening as a pure function of time t (s), ported from storkFrame() in first_run_preview_v5 (fr.js).
// Positions are px inside the stage box, as in the preview.
const lerp = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));
const ease = (k) => (k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k));
const PET_W = 120;
const place = (img, x, y, turn = 0) => { img.style.transform = `translate(${x}px,${y}px) rotate(${turn}deg)`; };

function storkFrame(t, parts, still) {
  const { stage, stork, box, pet, fx, caption, story, end, skyLine } = parts;
  const art = assets.stork;
  const w = stage.clientWidth, h = stage.clientHeight, cx = w / 2, ground = h * 0.74;
  // The stork: in from the upper right (0–2 s), sets the box down (2–4 s), flies off to the upper left (4–5.8 s).
  let sx, sy;
  if (t < 2) { const k = ease(t / 2); sx = lerp(w + 20, cx - 20, k); sy = lerp(-140, h * 0.28, k); }
  else if (t < 4) { const k = ease((t - 2) / 2); sx = lerp(cx - 20, cx - 2, k); sy = lerp(h * 0.28, ground - 150, k); }
  else { const k = ease((t - 4) / 1.6); sx = lerp(cx - 2, -260, k); sy = lerp(ground - 150, -160, k); }
  stork.hidden = still || t >= 5.8;
  const down = Math.floor(t * 5.5) % 2 === 1;
  stork.src = t < 4 ? (down ? art.stork.down : art.stork.up) : (down ? art.stork.downEmpty : art.stork.upEmpty);
  place(stork, sx, sy);
  // The box: lands at 4 s, shakes with sparkles (4.4–6 s), opens at 7 s.
  const petX = cx - PET_W / 2, petY = ground - PET_W * 0.97, bw = PET_W * 0.78, boxX = petX + PET_W * 0.11, boxY = ground - bw * 0.9;
  box.hidden = !((t >= 4 && t < 6) || t >= 7);
  box.src = t >= 7 ? art.boxOpen : art.box;
  place(box, boxX, boxY, t > 4.4 && t < 6 ? Math.sin(t * 28) * 4 : 0);
  // BOBO: peeks out (36, 6–7 s), jumps out (18, 7–8 s), smiles at the person (32, from 8 s).
  pet.hidden = t < 6;
  let px = petX, py = petY, face = 36;
  if (t < 7) py = petY + 6 * Math.sin(Math.min(1, (t - 6) / 0.3) * Math.PI);
  else {
    const k = Math.min(1, (t - 7) / 0.6);
    face = t < 8 ? 18 : 32;
    px = lerp(petX, petX - PET_W * 0.55, k);
    py = lerp(petY, ground - PET_W * 0.95, k) - Math.sin(k * Math.PI) * PET_W * 0.5;
  }
  if (pet.dataset.face !== String(face)) { pet.src = emoteSrc(face); pet.dataset.face = String(face); }
  place(pet, px, py);
  // Sparkles and hearts circle the shaking box; hearts rise over BOBO at the end.
  const bits = [];
  if (t > 4.4 && t < 6.6) for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + t * 2, r = 54 + 8 * Math.sin(t * 3 + i);
    bits.push([i % 3 === 2 ? art.heart : art.sparkle, cx - 10 + Math.cos(a) * r, boxY + bw * 0.3 + Math.sin(a) * r * 0.6, 0.4 + 0.6 * Math.abs(Math.sin(t * 4 + i))]);
  }
  if (t >= 8) for (let i = 0; i < (still ? 2 : 3); i++) {
    const k = still ? 0.3 : ((t - 8) * 0.8 + i / 3) % 1;
    bits.push([art.heart, petX - PET_W * 0.35 + i * 28, ground - PET_W * 1.25 - k * 40, 1 - k]);
  }
  fx.replaceChildren(...bits.map(([src, x, y, op]) => {
    const img = el("img", { class: "stork-sprite", src, alt: "", width: 21 });
    img.style.opacity = op.toFixed(2);
    place(img, x, y);
    return img;
  }));
  // Story lines: line 1 at 0.2–2 s, line 2 at 2–4 s, each fading in and out. Reduced motion shows both at the end.
  const line = still ? "" : t >= 0.2 && t < 2 ? copy.stork.title : t >= 2 && t < 4 ? copy.stork.line : "";
  if (line && caption.textContent !== line) caption.textContent = line;
  caption.style.opacity = String(Math.max(0, !line ? 0 : t < 0.6 ? (t - 0.2) / 0.4 : t > 3.6 ? (4 - t) / 0.4 : 1));
  story.hidden = !still;
  end.hidden = t < 8.2;
  skyLine.hidden = t < 8.2;
}

/** Builds the opening. onDone runs once, from Skip or the end button (labelled doneLabel). Returns { node, stop }. */
export function storkOpening({ onDone, doneLabel = copy.stork.hello }) {
  let frame = 0;
  let finished = false;
  const stop = () => cancelAnimationFrame(frame);
  const done = () => {
    if (finished) return;
    finished = true;
    stop();
    onDone();
  };
  // Skip comes first in the page so keyboard and screen-reader users reach it at once.
  const skip = el("button", { class: "btn stork-skip", type: "button", onclick: done }, copy.stork.skip);
  const sprite = (cls, src, width) => el("img", { class: `stork-sprite ${cls}`, src, alt: "", width, hidden: true });
  const story = el("p", { class: "stork-story", hidden: true }, `${copy.stork.title} ${copy.stork.line}`);
  const parts = {
    stork: sprite("stork-bird", assets.stork.stork.up, 168),
    box: sprite("stork-box", assets.stork.box, Math.round(PET_W * 0.78)),
    pet: el("img", { class: "stork-sprite", src: emoteSrc(36), alt: emoteAlt(32), width: PET_W, hidden: true }),
    fx: el("div", { "aria-hidden": "true" }),
    caption: el("p", { class: "stork-caption", "aria-live": "polite" }),
    story,
    // The end-frame tagline sits up in the sky, above BOBO; the button stays at the bottom.
    skyLine: el("p", { class: "stork-tagline stork-sky-line", hidden: true }, copy.stork.tagline),
    end: el("div", { class: "stork-end", hidden: true }, [
      story,
      el("button", { class: "btn primary", type: "button", onclick: done }, doneLabel),
    ]),
  };
  parts.stage = el("section", { class: "stork-stage", "aria-label": copy.stork.title }, [
    el("img", { class: "stork-scene", src: assets.stork.scene, alt: "" }),
    parts.box, parts.pet, parts.stork, parts.fx, parts.caption, parts.skyLine, parts.end,
  ]);
  const node = el("div", { class: "stork stork-opening" }, [skip, parts.stage]);

  const still = document.documentElement.dataset.reducedMotion === "true" || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const endAt = config.storkOpeningMs / 1000;
  // Wait one frame so the stage has its size. No auto-advance: the last frame holds until the person taps.
  frame = requestAnimationFrame((start) => {
    if (still) return storkFrame(endAt, parts, true);
    const t0 = start ?? performance.now();
    const tick = (now) => {
      const t = Math.min(endAt, (now - t0) / 1000);
      storkFrame(t, parts, false);
      if (t < endAt) frame = requestAnimationFrame(tick);
    };
    tick(t0);
  });
  return { node, stop };
}
