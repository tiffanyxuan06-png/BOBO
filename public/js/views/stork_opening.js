// The 9 s stork opening (S2; App Flow Journey 1 step 5; PRD F02), shared by S2 after sign-up and by the S25 tutorial
// replay from Settings. It follows the approved Q7 story and the STORK_ASSET_SPEC S-2 storyboard, ported from the
// teammate's first_run_preview_v5 (yj, 3 Dec 2026). Pictures and words only: no API, no store, nothing saved.
// Skip ends it at once; reduced motion shows the last frame still; the last frame holds until the person taps.
// Canvas Intro board (yj, 4 Dec 2026): the story lines sit in a card at the top, "Sound on" top left, Skip top
// right, and the end frame says "Meet Your BOBO" with "Name your BOBO" and "or tap anywhere" at the bottom.
import { assets } from "../assets.js";
import { config } from "../config.js";
import { copy } from "../copy.js";
import { el } from "../dom.js";
import { emoteAlt, emoteSrc } from "../pet.js";
import { storkSfxMuted } from "../sfx_rules.js";

// The 9 s opening as a pure function of time t (s), ported from storkFrame() in first_run_preview_v5 (fr.js).
// Positions are px inside the stage box, as in the preview.
const lerp = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));
const ease = (k) => (k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k));
const PET_W = 120;
const place = (img, x, y, turn = 0) => { img.style.transform = `translate(${x}px,${y}px) rotate(${turn}deg)`; };

function storkFrame(t, parts, still) {
  const { stage, stork, storkEmpty, box, pet, fx, caption, story, end, endCard } = parts;
  const art = assets.stork;
  const w = stage.clientWidth, h = stage.clientHeight, cx = w / 2, ground = h * 0.74;
  // The stork: in from the upper right (0–2 s), sets the box down (2–4 s), flies off to the upper left (4–5.8 s).
  let sx, sy;
  if (t < 2) { const k = ease(t / 2); sx = lerp(w + 20, cx - 20, k); sy = lerp(-140, h * 0.28, k); }
  else if (t < 4) { const k = ease((t - 2) / 2); sx = lerp(cx - 20, cx - 2, k); sy = lerp(h * 0.28, ground - 150, k); }
  else { const k = ease((t - 4) / 1.6); sx = lerp(cx - 2, -260, k); sy = lerp(ground - 150, -160, k); }
  // Two pictures, one shown: swapping one img's src to the empty stork kept the old (box-carrying) picture on a
  // slow load, so two boxes showed next to the landed one (QA 7 Dec).
  const carrying = t < 4;
  stork.hidden = still || !carrying;
  storkEmpty.hidden = still || carrying || t >= 5.8;
  const down = Math.floor(t * 5.5) % 2 === 1;
  const bird = carrying ? stork : storkEmpty;
  const src = carrying ? (down ? art.stork.down : art.stork.up) : (down ? art.stork.downEmpty : art.stork.upEmpty);
  if (bird.getAttribute("src") !== src) bird.setAttribute("src", src);
  place(bird, sx, sy);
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
  // Story lines in the top card: line 1 at 0.2–2 s, line 2 at 2–4.4 s, "Peekaboo!" at 6–8 s, then the end card.
  // Reduced motion shows lines 1 and 2 together above the button.
  const line = still ? "" : t >= 0.2 && t < 2 ? copy.stork.title : t >= 2 && t < 4.4 ? copy.stork.line : t >= 6 && t < 8 ? copy.stork.peek : "";
  if (line && caption.textContent !== line) caption.textContent = line;
  caption.hidden = !line;
  story.hidden = !still;
  end.hidden = t < 8.2;
  endCard.hidden = t < 8.2;
}

/** Builds the opening. onDone runs once, from Skip or the end button (labelled doneLabel). Returns { node, stop }. */
export function storkOpening({ onDone, doneLabel = copy.stork.nameCta }) {
  let frame = 0;
  let finished = false;
  let wings = null; // the wing-flap sound, made only when the opening plays with motion
  let drop = null; // box lands
  let sparkle = null; // magic sparkle
  const mute = (on) => document.dispatchEvent(new CustomEvent("bobo:mute", { detail: { on } })); // background music (music.js)
  const stop = () => { cancelAnimationFrame(frame); wings?.pause(); drop?.pause(); sparkle?.pause(); mute(false); };
  const done = () => {
    if (finished) return;
    finished = true;
    stop();
    onDone();
  };
  // Skip comes first in the page so keyboard and screen-reader users reach it at once.
  const skip = el("button", { class: "btn chip stork-skip", type: "button", onclick: done }, copy.stork.skip);
  // Sound on / off for this showing only: the stork sounds and the background music (yj, 5 Dec 2026). It starts
  // on when either Settings › Sound effects or Music is on (saved on the account, app.js copies them to <html>).
  const d = document.documentElement.dataset;
  let soundOn = d.sfx !== "false" || d.music !== "false";
  const sfxMuted = () => storkSfxMuted({ chipOn: soundOn, sfxOn: d.sfx !== "false" }); // the chip can say on for Music alone
  const sound = el("button", { class: "btn chip stork-sound", type: "button", "aria-pressed": String(soundOn) }, soundOn ? copy.stork.soundOn : copy.stork.soundOff);
  sound.addEventListener("click", () => {
    soundOn = !soundOn;
    sound.setAttribute("aria-pressed", String(soundOn));
    sound.textContent = soundOn ? copy.stork.soundOn : copy.stork.soundOff;
    for (const a of [wings, drop, sparkle]) if (a) a.muted = sfxMuted();
    mute(!soundOn);
  });
  const sprite = (cls, src, width) => el("img", { class: `stork-sprite ${cls}`, src, alt: "", width, hidden: true });
  const story = el("p", { class: "stork-story", hidden: true }, `${copy.stork.title} ${copy.stork.line}`);
  const parts = {
    stork: sprite("stork-bird", assets.stork.stork.up, 168),
    storkEmpty: sprite("stork-bird", assets.stork.stork.upEmpty, 168),
    box: sprite("stork-box", assets.stork.box, Math.round(PET_W * 0.78)),
    pet: el("img", { class: "stork-sprite", src: emoteSrc(36), alt: emoteAlt(32), width: PET_W, hidden: true }),
    fx: el("div", { "aria-hidden": "true" }),
    caption: el("p", { class: "stork-caption h", "aria-live": "polite", hidden: true }),
    story,
    // The end frame: "Meet Your BOBO" in the top card; the button and "or tap anywhere" at the bottom.
    endCard: el("div", { class: "stork-caption stork-end-card", hidden: true }, [
      el("h2", { class: "h" }, copy.stork.hello),
      el("p", { class: "muted" }, copy.stork.welcome),
    ]),
    end: el("div", { class: "stork-end", hidden: true }, [
      story,
      el("button", { class: "btn primary", type: "button", onclick: done }, doneLabel),
      el("p", { class: "hint" }, copy.stork.tapAnywhere),
    ]),
  };
  parts.stage = el("section", { class: "stork-stage", "aria-label": copy.stork.title }, [
    el("img", { class: "stork-scene", src: assets.stork.scene, alt: "" }),
    parts.box, parts.pet, parts.stork, parts.storkEmpty, parts.fx, parts.caption, parts.endCard, parts.end,
  ]);
  // "or tap anywhere": once the end frame shows, a tap on the picture does what the button does.
  parts.stage.addEventListener("click", () => { if (!parts.end.hidden) done(); });
  const node = el("div", { class: "stork stork-opening" }, [skip, sound, parts.stage]);

  // Skip hides once the end frame shows: its own button and "or tap anywhere" do the same (UX review, 5 Dec).
  const show = (t, isStill) => { storkFrame(t, parts, isStill); skip.hidden = !parts.end.hidden; };
  const still = document.documentElement.dataset.reducedMotion === "true" || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const endAt = config.storkOpeningMs / 1000;
  // Load every picture the opening swaps to before it starts (6 Dec bug, live site): an <img> keeps showing its old
  // picture until the new src has downloaded, so on a slow first visit BOBO stayed "peeking from the box" (36) next
  // to the opened box. Capped at 3 s so a slow network never holds the opening back.
  const art = assets.stork;
  const ready = Promise.race([
    Promise.allSettled([emoteSrc(18), emoteSrc(32), art.box, art.boxOpen, art.heart, art.sparkle, art.stork.down, art.stork.upEmpty, art.stork.downEmpty]
      .map((src) => (typeof Image === "function" ? Object.assign(new Image(), { src }).decode?.() : undefined))), // no Image in tests
    new Promise((r) => setTimeout(r, 3000)),
  ]);
  // Then wait one frame so the stage has its size. No auto-advance: the last frame holds until the person taps.
  ready.then(() => { if (!finished) frame = requestAnimationFrame((start) => {
    if (still) return show(endAt, true);
    // Wing flaps as the stork flies in (0.2 s) and away (4.2 s), STORK_ASSET_SPEC S-2. Muted while the Sound chip is
    // off (it starts as Settings › Sound effects); S2 opens from a tap, so the browser allows it.
    // The box lands at 4.0 s and the magic sparkles at 4.6 s and 5.6 s (chosen 4 Dec 2026; config.sfx.storkCues).
    wings = new Audio(assets.stork.wings);
    drop = new Audio(assets.stork.drop);
    sparkle = new Audio(assets.stork.sparkleSound);
    for (const a of [wings, drop, sparkle]) a.muted = sfxMuted();
    const cues = [0.2, 4.2];
    const extra = [
      ...config.sfx.storkCues.drop.map((at) => ({ at, a: drop })),
      ...config.sfx.storkCues.sparkle.map((at) => ({ at, a: sparkle })),
    ].sort((x, y) => x.at - y.at);
    const t0 = start ?? performance.now();
    const tick = (now) => {
      const t = Math.min(endAt, (now - t0) / 1000);
      if (wings && cues.length && t >= cues[0]) { cues.shift(); wings.currentTime = 0; wings.play().catch(() => {}); }
      while (extra.length && t >= extra[0].at) { const { a } = extra.shift(); a.currentTime = 0; a.play().catch(() => {}); }
      show(t, false);
      if (t < endAt) frame = requestAnimationFrame(tick);
    };
    tick(t0);
  }); });
  return { node, stop };
}
