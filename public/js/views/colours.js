// S14d Colours & accessories (App Flow §3: "Pick an unlocked colour … no sound"; UI · C51 accessories by level).
// Colours: unlocked ones only. Accessories: all shown, locked ones disabled with their level.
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
      accessoryPicker(model),
      status,
      error,
    ].filter(Boolean));
  }

  // S14d (UI · C51): None, Party hat (from the start), then by level. Locked ones show their level and can't be picked.
  function accessoryPicker(model) {
    const list = model.settings.accessories ?? [];
    const current = model.settings.accessory ?? null;
    const option = (id, label, unlocked, level) => {
      const inputId = `acc-${id ?? "none"}`;
      const radio = el("input", { type: "radio", id: inputId, name: "accessory", value: id ?? "", checked: id === current, disabled: !unlocked });
      radio.addEventListener("change", async () => {
        if (!radio.checked) return;
        error.hidden = true;
        status.textContent = copy.errors.saving;
        try {
          await api.settings({ accessory: id });
          status.textContent = copy.colours.saved;
          await store.load({ userId: ctx.state.user?.id });
        } catch (err) {
          status.textContent = "";
          error.textContent = err.status ? err.message : copy.errors.connect;
          error.hidden = false;
          const prev = document.getElementById(`acc-${current ?? "none"}`);
          if (prev) prev.checked = true;
        }
      });
      return el("div", { class: `acc-option${unlocked ? "" : " locked"}` }, [
        radio,
        el("label", { for: inputId }, [
          unlocked ? null : el("span", { class: "lock-tag" }, copy.colours.level(level)),
          el("span", { class: "acc-icon", "aria-hidden": "true" }, copy.colours.icons[id ?? "none"]),
          el("span", {}, copy.colours.accessoryNames[id ?? "none"]),
          unlocked ? null : el("span", { class: "visually-hidden" }, copy.colours.lockedAt(level)),
        ]),
      ]);
    };
    return el("fieldset", { class: "field acc-grid" }, [
      el("legend", {}, copy.colours.accessories),
      option(null, null, true, 0),
      ...list.map((a) => option(a.id, null, a.unlocked, a.level)),
    ]);
  }

  const unsubscribe = store.subscribe(draw);
  onLeave(unsubscribe);
  store.clearColourDot(); // seen: hide the dot on Me
  draw();
  if (!store.state.model) store.load({ userId: ctx.state.user?.id });
  return root;
}
