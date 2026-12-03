// S2 Stork delivery + name (App Flow Journey 1 step 5, §3 Onboarding; PRD F02).
// Still images for now (box opens with 22 shocked, BOBO jumps out with 32 greeting); the final
// 5 s stork animation is the design teammate's. Skip jumps to the end frame.
import { config } from "../config.js";
import { copy } from "../copy.js";
import { el } from "../dom.js";
import { nameError, petNameFrom } from "../home_rules.js";
import { DEFAULT_COLOUR, tintLabel, TINTS } from "../pet.js";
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

export function renderStork(ctx) {
  const { onLeave, signOutBlock } = ctx;
  const root = el("div", { class: "stork" });
  let timer = null;

  function showName() {
    clearTimeout(timer);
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

  root.append(
    el("section", { class: "stork-delivery", "aria-labelledby": "stork-title" }, [
      // On-screen text of the approved Q7 storyboard (0.2–2.0 s and 2.0–4.0 s), shown together: the 9 s timing
      // and the stork art are not built yet (art and sounds are placeholders, MISSING_REGISTER M8).
      el("h2", { id: "stork-title" }, copy.stork.title),
      el("p", { class: "stork-line" }, copy.stork.line),
      petImage({ emote: 22, still: true }),
      el("div", { class: "actions" }, el("button", { class: "btn", type: "button", onclick: showName }, copy.stork.skip)),
    ]),
  );
  timer = setTimeout(showName, config.storkMs);
  onLeave(() => clearTimeout(timer));
  return root;
}
