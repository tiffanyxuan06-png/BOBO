// S2 Stork delivery + name (App Flow Journey 1 step 5, §3 Onboarding; PRD F02).
// The 9 s opening follows the approved Q7 story and the STORK_ASSET_SPEC S-2 storyboard, ported from the
// teammate's first_run_preview_v5 (yj, 3 Dec 2026). Placeholder art; no sound until the recorded files exist.
// Skip goes straight to the name form; reduced motion shows the last frame still.
import { assets } from "../assets.js";
import { config } from "../config.js";
import { copy } from "../copy.js";
import { el } from "../dom.js";
import { nameError, petNameFrom } from "../home_rules.js";
import { DEFAULT_COLOUR, emoteAlt, emoteSrc, tintLabel, TINTS } from "../pet.js";
import { petImage } from "./pet_figure.js";

// Default ginger-cream selected and 7 locked circles (App Flow Journey 1 step 5).
function colourRow() {
  return el("fieldset", { class: "colour-row" }, [
    el("legend", {}, copy.stork.colour),
    el("ul", { class: "swatches" }, [
      el("li", { class: "swatch", "data-colour": DEFAULT_COLOUR, "aria-current": "true" }, copy.stork.selected(tintLabel(DEFAULT_COLOUR))),
      ...TINTS.map((id, i) =>
        el("li", { class: "swatch locked", "data-colour": id }, [
          el("span", { "aria-hidden": "true" }, copy.stork.lock),
          el("span", { class: "visually-hidden" }, copy.stork.lockedColour(i + 1)),
        ]),
      ),
    ]),
    el("p", { class: "hint" }, copy.stork.colourHint),
  ]);
}

/** The name form. Next saves the name (empty → "BOBO"), then S3 the first time, otherwise Home. */
function nameForm({ api, state, store, navigate }) {
  const input = el("input", { id: "pet-name-input", name: "name", value: petNameFrom(""), autocomplete: "off", "aria-describedby": "pet-name-hint pet-name-error" });
  const fieldError = el("p", { class: "field-error", id: "pet-name-error", hidden: true });
  const formError = el("p", { class: "form-error", role: "alert", hidden: true });
  const next = el("button", { class: "btn primary", type: "submit" }, copy.stork.next);

  const showFieldError = (msg) => {
    fieldError.textContent = msg ?? "";
    fieldError.hidden = !msg;
    input.setAttribute("aria-invalid", msg ? "true" : "false");
  };
  const setBusy = (busy) => {
    next.disabled = busy;
    next.toggleAttribute("aria-busy", busy);
    next.textContent = busy ? copy.errors.saving : copy.stork.next;
  };
  input.addEventListener("input", () => showFieldError(nameError(input.value)));

  async function submit(event) {
    event.preventDefault();
    const problem = nameError(input.value);
    if (problem) {
      showFieldError(problem);
      input.focus();
      return;
    }
    const firstTime = !state.has_pet;
    setBusy(true);
    formError.hidden = true;
    try {
      // "Welcome a new BOBO" (App Flow Journey 6 step 6) arrives here with ?new=1.
      if (new URLSearchParams(location.search).get("new") === "1") await api.newPet(petNameFrom(input.value));
      else await api.petName(petNameFrom(input.value));
      state.has_pet = true;
      await store.load({ userId: state.user?.id }); // Home must not act on the old (dead) BOBO still in the store
      navigate("/home", { replace: true });
    } catch (err) {
      if (err.field === "name") showFieldError(err.message);
      else {
        formError.textContent = err.status ? err.message : copy.errors.connect;
        formError.hidden = false;
      }
      setBusy(false);
    }
  }

  const form = el("form", { class: "form", novalidate: true, onsubmit: submit }, [
    el("div", { class: "field" }, [
      el("label", { for: "pet-name-input" }, copy.stork.nameLabel),
      input,
      el("p", { class: "hint", id: "pet-name-hint" }, copy.stork.nameHint),
      fieldError,
    ]),
    // Name suggestions (UI · NameBobo): a tap fills the box; the person can still type their own.
    el("div", { class: "name-chips", role: "group", "aria-label": copy.stork.suggestions }, copy.stork.names.map((n) => el("button", {
      class: "btn chip", type: "button",
      onclick: () => { input.value = n; showFieldError(null); input.focus(); },
    }, n))),
    colourRow(),
    formError,
    next,
  ]);
  return { form, input };
}

// The 9 s opening as a pure function of time t (s), ported from storkFrame() in first_run_preview_v5 (fr.js).
// Positions are px inside the stage box, as in the preview.
const lerp = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));
const ease = (k) => (k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k));
const PET_W = 120;
const place = (img, x, y, turn = 0) => { img.style.transform = `translate(${x}px,${y}px) rotate(${turn}deg)`; };

function storkFrame(t, parts, still) {
  const { stage, stork, box, pet, fx, caption, story, end } = parts;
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
}

export function renderStork(ctx) {
  const { onLeave, signOutBlock } = ctx;
  const root = el("div", { class: "stork stork-opening" });
  let frame = 0;

  function showName() {
    cancelAnimationFrame(frame);
    root.classList.remove("stork-opening");
    const { form, input } = nameForm(ctx);
    root.replaceChildren(
      // End-frame text from the approved Q7 content (01_approved/first_run_content): tagline + "Meet Your BOBO".
      el("section", { class: "stork-name", "aria-labelledby": "stork-hello" }, [
        el("p", { class: "stork-tagline" }, copy.stork.tagline),
        el("h2", { id: "stork-hello" }, copy.stork.hello),
        petImage({ emote: 32 }),
        form,
      ]),
      ...signOutBlock(), // without a pet the guard keeps the user on S2, so Sign out must be here
    );
    input.focus();
    input.select();
  }

  // Skip comes first in the page so keyboard and screen-reader users reach it at once.
  const skip = el("button", { class: "btn stork-skip", type: "button", onclick: showName }, copy.stork.skip);
  const sprite = (cls, src, width) => el("img", { class: `stork-sprite ${cls}`, src, alt: "", width, hidden: true });
  const story = el("p", { class: "stork-story", hidden: true }, `${copy.stork.title} ${copy.stork.line}`);
  const parts = {
    stork: sprite("stork-bird", assets.stork.stork.up, 168),
    box: sprite("stork-box", assets.stork.box, Math.round(PET_W * 0.78)),
    pet: el("img", { class: "stork-sprite", src: emoteSrc(36), alt: emoteAlt(32), width: PET_W, hidden: true }),
    fx: el("div", { "aria-hidden": "true" }),
    caption: el("p", { class: "stork-caption", "aria-live": "polite" }),
    story,
    end: el("div", { class: "stork-end", hidden: true }, [
      story,
      el("p", { class: "stork-tagline" }, copy.stork.tagline),
      el("button", { class: "btn primary", type: "button", onclick: showName }, copy.stork.hello),
    ]),
  };
  parts.stage = el("section", { class: "stork-stage", "aria-label": copy.stork.title }, [
    el("img", { class: "stork-scene", src: assets.stork.scene, alt: "" }),
    parts.box, parts.pet, parts.stork, parts.fx, parts.caption, parts.end,
  ]);
  root.append(skip, parts.stage);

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
  onLeave(() => cancelAnimationFrame(frame));
  return root;
}
