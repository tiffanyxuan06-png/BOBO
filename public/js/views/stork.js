// S2 Stork delivery + name (App Flow Journey 1 step 5, §3 Onboarding; PRD F02).
// The 9 s opening follows the approved Q7 story and the STORK_ASSET_SPEC S-2 storyboard, ported from the
// teammate's first_run_preview_v5 (yj, 3 Dec 2026). Placeholder art; no sound until the recorded files exist.
// Skip goes straight to the name form; reduced motion shows the last frame still.
import { copy } from "../copy.js";
import { el } from "../dom.js";
import { nameError, petNameFrom } from "../home_rules.js";
import { DEFAULT_COLOUR, tintLabel, TINTS } from "../pet.js";
import { petImage } from "./pet_figure.js";
import { storkOpening } from "./stork_opening.js";

// Default ginger-cream selected and 7 locked circles (App Flow Journey 1 step 5). Each circle shows BOBO in its own
// colour, the locked ones faded with a small lock, so you can see what is waiting (yj, 5 Dec 2026).
const SWATCH_EMOTE = 18; // happy
function colourRow() {
  return el("fieldset", { class: "colour-row" }, [
    el("legend", {}, copy.stork.colour),
    el("ul", { class: "swatches" }, [
      el("li", { class: "swatch", "data-colour": DEFAULT_COLOUR, "aria-current": "true" }, [
        petImage({ emote: SWATCH_EMOTE, colour: DEFAULT_COLOUR, size: "small", still: true }),
        el("span", { class: "visually-hidden" }, copy.stork.selected(tintLabel(DEFAULT_COLOUR))),
      ]),
      ...TINTS.map((id, i) =>
        el("li", { class: "swatch locked", "data-colour": id }, [
          petImage({ emote: SWATCH_EMOTE, colour: id, size: "small", still: true }),
          el("span", { class: "swatch-lock", "aria-hidden": "true" }, copy.stork.lock),
          el("span", { class: "visually-hidden" }, copy.stork.lockedColour(i + 1)),
        ]),
      ),
    ]),
    el("p", { class: "hint" }, copy.stork.colourHint),
  ]);
}

/** The name form. Next saves the name (empty → "BOBO"), then S3 the first time, otherwise Home. */
function nameForm({ api, state, store, navigate }) {
  // Empty is fine: it saves as "BOBO" (petNameFrom). The placeholder shows an idea (canvas NameBobo board).
  const input = el("input", { id: "pet-name-input", name: "name", placeholder: copy.stork.namePlaceholder, autocomplete: "off", "aria-describedby": "pet-name-hint pet-name-error" });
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
      el("label", { for: "pet-name-input" }, copy.stork.nameField),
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

export function renderStork(ctx) {
  const { onLeave, signOutBlock } = ctx;
  let root = null;

  function showName() {
    root.classList.remove("stork-opening");
    const { form, input } = nameForm(ctx);
    root.replaceChildren(
      // Canvas NameBobo board (yj, 4 Dec 2026): BOBO waving, the question, one line, the form, "Start together".
      el("section", { class: "stork-name", "aria-labelledby": "stork-hello" }, [
        petImage({ emote: 32 }),
        el("h2", { id: "stork-hello", class: "h" }, copy.stork.nameLabel),
        el("p", { class: "muted" }, copy.stork.nameLine),
        form,
      ]),
      ...signOutBlock(), // without a pet the guard keeps the user on S2, so Sign out must be here
    );
    input.focus();
  }

  // Right after sign-up (and for Welcome a new BOBO) the stork brings the box first; then the name form.
  // Settings › Sound & motion › "Watch the stork opening again" (?replay=1) plays it only, then goes back.
  const replay = new URLSearchParams(location.search).get("replay") === "1";
  const opening = replay
    ? storkOpening({ onDone: () => ctx.navigate("/settings/sound", { replace: true }), doneLabel: copy.settings.storkDone })
    : storkOpening({ onDone: showName });
  root = opening.node;
  onLeave(opening.stop);
  return root;
}
