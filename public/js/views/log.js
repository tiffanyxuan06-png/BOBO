// S6 Quick log (App Flow §3, Journey 14; UI · C33): Meal, Water, Exercise, Rest, Sleep, Study break, Something else;
// "When" (just now or earlier today); the log goes back to Home with a 10-second Undo (DELETE /api/logs/:id,
// checked on the server). Optimistic: BOBO already shows eating / drinking; the server reply then sets HP,
// growth and quests (store.js). Offline taps are queued and have no Undo until they are sent.
import { config } from "../config.js";
import { copy } from "../copy.js";
import { assets } from "../assets.js";
import { el, pxIcon } from "../dom.js";
import { localHm } from "../reminder_rules.js";

export function renderLog(ctx) {
  const { store, navigate, toast } = ctx;
  const preselected = new URLSearchParams(location.search).get("type");
  let type = copy.log.types.some((b) => b.type === preselected) ? preselected : null;
  let ago = 0;

  const save = el("button", { class: "btn primary", type: "submit", disabled: !type }, type ? copy.log.saveAs(type) : copy.log.pickFirst);
  const other = el("input", { id: "log-other", name: "value", maxlength: 100, autocomplete: "off", placeholder: copy.log.otherPlaceholder });
  const otherField = el("div", { class: "field", hidden: type !== "other" }, [el("label", { for: "log-other" }, copy.log.otherLabel), other]);

  const icon = (b) => (config.logIcons[b.type] ? pxIcon(assets.icons.viewBox, assets.icons[config.logIcons[b.type]]) : b.icon);
  const tiles = copy.log.types.map((b) => {
    const id = `log-${b.type}`;
    const radio = el("input", { type: "radio", id, name: "type", value: b.type, class: "tile-input", checked: b.type === type });
    radio.addEventListener("change", () => {
      type = b.type;
      save.disabled = false;
      save.textContent = copy.log.saveAs(type);
      otherField.hidden = type !== "other";
    });
    return el("div", { class: "log-tile" }, [radio, el("label", { for: id }, [el("span", { class: "log-icon", "aria-hidden": "true" }, icon(b)), el("span", {}, b.label)])]);
  });

  const when = el("select", { id: "log-when", name: "when" }, [
    ...config.logWhen.map((m) => el("option", { value: String(m) }, copy.log.when(m))),
    el("option", { value: "night" }, copy.log.lastNight),
  ]);
  when.addEventListener("change", () => (ago = when.value === "night" ? sinceLastNight(store.state.model) : Number(when.value)));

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

// Minutes from yesterday at config.logLastNightHour (the user's zone, BOBO's clock) to now.
function sinceLastNight(model) {
  const [h, m] = localHm(Date.now() + (model?.clock_offset_ms ?? 0), model?.settings?.timezone).split(":").map(Number);
  return h * 60 + m + (24 - config.logLastNightHour) * 60;
}

/** The "Water logged · +10 energy · Undo" bar on Home for 10 s (Journey 14). Home's bowl, cup and bed use it too. */
export function showUndo({ store, toast }, type, logId, hp) {
  if (!logId) return toast(copy.log.saved);
  const model = store.state.model;
  const time = localHm(Date.now() + (model?.clock_offset_ms ?? 0), model?.settings?.timezone);
  undoBar(copy.log.logged(type, hp, (model?.pet?.hp ?? 0) >= config.hpFull, time), async () => {
    const r = await store.undoLog(logId);
    toast(r.ok ? copy.log.undone : r.error ?? copy.errors.connect);
  });
}

/** The dark bar with Undo for config.undoMs: a log, or a skipped quest on Home. */
export function undoBar(text, onUndo) {
  document.querySelector(".undo-bar")?.remove();
  const bar = el("div", { class: "undo-bar", role: "status", "aria-live": "polite" }, [
    el("span", {}, text),
    el("button", { class: "btn btn-g", type: "button" }, copy.log.undo),
  ]);
  const timer = setTimeout(() => bar.remove(), config.undoMs);
  bar.querySelector("button").addEventListener("click", () => {
    clearTimeout(timer);
    bar.remove();
    onUndo();
  });
  document.querySelector(".phone")?.append(bar);
}
