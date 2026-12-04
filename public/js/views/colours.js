// S14d Colours (App Flow §3: "Pick an unlocked colour … no sound"). Unlocked colours only.
// Accessories were removed on 4 Dec 2026 (PRD C51 withdrawn): BOBO's look is its fur colour.
import { copy } from "../copy.js";
import { el } from "../dom.js";
import { DEFAULT_COLOUR, emoteFor, tintLabel, TINTS } from "../pet.js";
import { petImage } from "./pet_figure.js";

export function renderColours(ctx) {
  const { api, store, onLeave } = ctx;
  const root = el("div", { class: "colours" });
  const status = el("p", { class: "save-status", role: "status", "aria-live": "polite" });
  const error = el("p", { class: "form-error", role: "alert", hidden: true });

  function draw() {
    const { model, loading } = store.state;
    if (!model?.pet) {
      // After a death there is no BOBO to dress (Home's rests card leads to a new one), so no error is shown.
      const noPet = model && !loading;
      root.replaceChildren(
        loading
          ? el("p", { role: "status" }, copy.errors.loading)
          : noPet
            ? el("p", { class: "status-line" }, copy.colours.noPet)
            : el("div", { class: "status", role: "alert" }, [
                el("p", {}, copy.colours.loadError),
                el("button", { class: "btn primary", type: "button", onclick: () => store.load({ userId: ctx.state.user?.id }) }, copy.app.tryAgain),
              ]),
      );
      return;
    }
    const unlocked = [DEFAULT_COLOUR, ...TINTS.filter((t) => model.colours.unlocked.includes(t))];
    const current = model.pet.colour;
    const face = emoteFor({ hp: model.pet.hp, status: model.pet.status }) ?? 18;
    // Canvas SetLook board (yj, 4 Dec 2026): a big preview, a row of round swatches, then Save look.
    const preview = el("div", { class: "look-preview card" }, petImage({ emote: face, name: model.pet.name, colour: current }));
    const save = el("button", { class: "btn primary", type: "submit", disabled: true }, copy.colours.save);

    const options = unlocked.map((id) => {
      const inputId = `colour-${id}`;
      const radio = el("input", { type: "radio", id: inputId, name: "colour", value: id, checked: id === current });
      radio.addEventListener("change", () => {
        if (!radio.checked) return;
        preview.querySelector(".pet")?.setAttribute("data-colour", id);
        save.disabled = id === current;
        status.textContent = "";
      });
      return el("div", { class: "colour-option" }, [
        radio,
        el("label", { for: inputId }, [petImage({ emote: face, colour: id, size: "small", still: true }), el("span", { class: "visually-hidden" }, tintLabel(id))]),
      ]);
    });

    async function submit(event) {
      event.preventDefault();
      const id = new FormData(form).get("colour");
      if (!id || id === current) return;
      error.hidden = true;
      save.disabled = true;
      status.textContent = copy.errors.saving;
      try {
        await api.settings({ colour: id });
        status.textContent = copy.colours.saved;
        await store.load({ userId: ctx.state.user?.id });
      } catch (err) {
        status.textContent = "";
        error.textContent = err.status ? err.message : copy.errors.connect;
        error.hidden = false;
        save.disabled = false;
      }
    }

    // replaceChildren() would print a null as the word "null", so empty parts are left out.
    const form = el("form", { class: "form", novalidate: true, onsubmit: submit }, [...[
      el("fieldset", { class: "field set-card look-swatches" }, [el("legend", { class: "set-head" }, copy.colours.title), el("div", { class: "look-row" }, options)]),
      unlocked.length === 1 ? el("p", { class: "hint" }, copy.colours.hint) : null,
      save,
      status,
      error,
    ].filter(Boolean)]);
    root.replaceChildren(preview, form);
  }

  const unsubscribe = store.subscribe(draw);
  onLeave(unsubscribe);
  store.clearColourDot(); // seen: hide the dot on Me
  draw();
  if (!store.state.model) store.load({ userId: ctx.state.user?.id });
  return root;
}
