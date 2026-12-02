// Me > Colours & accessories (App Flow §3 Me: "Pick an unlocked colour … no sound").
// Shows unlocked items only; locked ones are not listed here.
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
      root.replaceChildren(
        loading
          ? el("p", { role: "status" }, copy.errors.loading)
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

    const options = unlocked.map((id) => {
      const inputId = `colour-${id}`;
      const radio = el("input", { type: "radio", id: inputId, name: "colour", value: id, checked: id === current });
      radio.addEventListener("change", async () => {
        if (!radio.checked) return;
        error.hidden = true;
        status.textContent = copy.errors.saving;
        try {
          await api.settings({ colour: id });
          status.textContent = copy.colours.saved;
          await store.load({ userId: ctx.state.user?.id });
        } catch (err) {
          status.textContent = "";
          error.textContent = err.status ? err.message : copy.errors.connect;
          error.hidden = false;
          const prev = root.querySelector(`input[value="${CSS.escape(current)}"]`);
          if (prev) prev.checked = true;
        }
      });
      return el("div", { class: "colour-option" }, [
        radio,
        el("label", { for: inputId }, [petImage({ emote: face, colour: id, size: "small", still: true }), el("span", {}, tintLabel(id))]),
      ]);
    });

    // replaceChildren() would print a null as the word "null", so empty parts are left out.
    root.replaceChildren(...[
      el("fieldset", { class: "field" }, [el("legend", {}, copy.colours.title), ...options]),
      unlocked.length === 1 ? el("p", { class: "hint" }, copy.colours.hint) : null,
      el("section", { class: "section", "aria-labelledby": "acc-title" }, [
        el("h3", { id: "acc-title" }, copy.colours.accessories),
        model.accessories.length
          ? el("ul", { class: "plain-list" }, model.accessories.map((a) => el("li", {}, String(a))))
          : el("p", { class: "empty" }, copy.colours.noAccessories),
      ]),
      status,
      error,
    ].filter(Boolean));
  }

  const unsubscribe = store.subscribe(draw);
  onLeave(unsubscribe);
  store.clearColourDot(); // seen: hide the dot on Me
  draw();
  if (!store.state.model) store.load({ userId: ctx.state.user?.id });
  return root;
}
