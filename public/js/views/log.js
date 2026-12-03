// S6 Quick log (App Flow §3, Journey 14; UI · C33): Meal, Water, Exercise, Rest, Study break, Something else;
// "When" (just now or earlier today); the log goes back to Home with a 10-second Undo (DELETE /api/logs/:id,
// checked on the server). Optimistic: BOBO already shows eating / drinking; the server reply then sets HP,
// growth and quests (store.js). Offline taps are queued and have no Undo until they are sent.
import { config } from "../config.js";
import { copy } from "../copy.js";
import { el } from "../dom.js";

export function renderLog(ctx) {
  const { store, navigate, toast } = ctx;
  const preselected = new URLSearchParams(location.search).get("type");
  let type = copy.log.types.some((b) => b.type === preselected) ? preselected : null;
  let ago = 0;

  const save = el("button", { class: "btn primary", type: "submit", disabled: !type }, type ? copy.log.saveAs(type) : copy.log.pickFirst);
  const other = el("input", { id: "log-other", name: "value", maxlength: 100, autocomplete: "off", placeholder: copy.log.otherPlaceholder });
  const otherField = el("div", { class: "field", hidden: type !== "other" }, [el("label", { for: "log-other" }, copy.log.otherLabel), other]);

  const tiles = copy.log.types.map((b) => {
    const id = `log-${b.type}`;
    const radio = el("input", { type: "radio", id, name: "type", value: b.type, class: "tile-input", checked: b.type === type });
    radio.addEventListener("change", () => {
      type = b.type;
      save.disabled = false;
      save.textContent = copy.log.saveAs(type);
      otherField.hidden = type !== "other";
    });
    return el("div", { class: "log-tile" }, [radio, el("label", { for: id }, [el("span", { class: "log-icon", "aria-hidden": "true" }, b.icon), el("span", {}, b.label)])]);
  });

  const when = el("select", { id: "log-when", name: "when" }, config.logWhen.map((m) => el("option", { value: String(m) }, copy.log.when(m))));
  when.addEventListener("change", () => (ago = Number(when.value)));

  const form = el("form", { class: "form quick-log", novalidate: true }, [
    el("fieldset", { class: "field" }, [el("legend", { class: "sec" }, copy.log.question), el("div", { class: "log-grid" }, tiles)]),
    otherField,
    el("div", { class: "field when" }, [el("label", { for: "log-when" }, copy.log.whenLabel), when]),
    preselected ? el("p", { class: "hint", id: "log-quest-hint" }, copy.log.questHint) : null,
    save,
  ].filter(Boolean));

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!type) return;
    const value = type === "other" ? other.value.trim() || null : null;
    const pending = store.log(type, value, ago);
    navigate("/home");
    pending.then((r) => {
      if (r?.error) return toast(r.error);
      if (r?.queued) return toast(copy.log.savedOffline);
      showUndo(ctx, type, r?.logId, r?.hpGiven);
    });
  });

  queueMicrotask(() => (form.querySelector("input:checked") ?? tiles[0]?.querySelector("input"))?.focus());
  return form;
}

/** The "Water logged · +10 energy · Undo" bar on Home for 10 s (Journey 14). */
function showUndo({ store, toast }, type, logId, hp) {
  document.querySelector(".undo-bar")?.remove();
  if (!logId) return toast(copy.log.saved);
  const bar = el("div", { class: "undo-bar", role: "status", "aria-live": "polite" }, [
    el("span", {}, copy.log.logged(type, hp)),
    el("button", { class: "btn btn-g", type: "button" }, copy.log.undo),
  ]);
  const timer = setTimeout(() => bar.remove(), config.undoMs);
  bar.querySelector("button").addEventListener("click", async () => {
    clearTimeout(timer);
    bar.remove();
    const r = await store.undoLog(logId);
    toast(r.ok ? copy.log.undone : r.error ?? copy.errors.connect);
  });
  document.querySelector(".phone")?.append(bar);
}
