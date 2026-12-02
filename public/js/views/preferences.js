// S3 Preferences (App Flow §3: "Toggles / quiet hours / memory mode / music — saved at once").
// First time after S2 (?first=1, ends with "Enter BOBO's world"); later opened from Me.
// Every change goes through settingsPatch (allow-list) → PATCH /api/settings.
import { el } from "../dom.js";
import { MEMORY_MODE_LABELS, REMINDER_LABELS, settingsPatch } from "../home_rules.js";

export function renderPreferences(ctx) {
  const { store } = ctx;
  const root = el("div", { class: "preferences" });
  // Never draw the form from the built-in defaults: opened directly, the saved settings aren't here yet, and a
  // default memory mode on screen would misstate what the user chose.
  async function open() {
    if (!store.state.model) {
      root.replaceChildren(el("p", { class: "status", role: "status" }, "Loading…"));
      await store.load({ userId: ctx.state.user?.id });
    }
    const { model } = store.state;
    root.replaceChildren(...(model
      ? form(ctx, model.settings)
      : [el("div", { class: "status", role: "alert" }, [
          el("p", {}, store.state.error),
          el("button", { class: "btn primary", type: "button", onclick: open }, "Try again"),
        ])]));
  }
  open();
  return root;
}

function form(ctx, settings) {
  const { api, store } = ctx;
  const first = new URLSearchParams(location.search).get("first") === "1";
  const status = el("p", { class: "save-status", role: "status", "aria-live": "polite" });

  // Save one change at once; on failure put the old value back and say why.
  async function save(field, value, revert, errorEl) {
    const patch = settingsPatch(field, value);
    errorEl.hidden = true;
    if (!patch) {
      errorEl.textContent = "That value can't be saved. Please check it.";
      errorEl.hidden = false;
      revert();
      return;
    }
    status.textContent = "Saving…";
    try {
      await api.settings(patch);
      status.textContent = "Saved";
      store.load({ userId: ctx.state.user?.id });
    } catch (err) {
      revert();
      status.textContent = "";
      errorEl.textContent = err.status ? err.message : "Couldn't connect. Try again.";
      errorEl.hidden = false;
    }
  }

  const errorLine = (id) => el("p", { class: "field-error", id, role: "alert", hidden: true });

  // Reminders: one switch per type.
  const remindersError = errorLine("reminders-error");
  const reminders = el("fieldset", { class: "field" }, [
    el("legend", {}, "Reminders"),
    ...Object.entries(REMINDER_LABELS).map(([type, label]) => {
      const box = el("input", { type: "checkbox", name: `reminder-${type}`, checked: settings.reminders[type] !== false, "aria-describedby": "reminders-error" });
      box.addEventListener("change", () => save(`reminder:${type}`, box.checked, () => (box.checked = !box.checked), remindersError));
      return el("label", { class: "check" }, [box, el("span", {}, label)]);
    }),
    remindersError,
  ]);

  // Quiet hours: start and end times.
  const quietError = errorLine("quiet-error");
  const timeInput = (field, label) => {
    const id = `${field}-input`;
    const input = el("input", { id, type: "time", value: settings[field], required: true, "aria-describedby": "quiet-hint quiet-error" });
    let last = settings[field];
    input.addEventListener("change", async () => {
      const value = input.value;
      await save(field, value, () => (input.value = last), quietError);
      if (input.value === value) last = value;
    });
    return el("div", { class: "field" }, [el("label", { for: id }, label), input]);
  };
  const quiet = el("fieldset", { class: "field" }, [
    el("legend", {}, "Quiet hours"),
    el("p", { class: "hint", id: "quiet-hint" }, "No reminders, checks or warnings during these hours."),
    timeInput("quiet_start", "From"),
    timeInput("quiet_end", "To"),
    quietError,
  ]);

  // Memory mode: Ask before saving (default) / I'll save myself / Off.
  const memoryError = errorLine("memory-error");
  let memoryLast = settings.memory_mode;
  const memory = el("fieldset", { class: "field" }, [
    el("legend", {}, "Memory mode"),
    ...Object.entries(MEMORY_MODE_LABELS).map(([mode, label]) => {
      const radio = el("input", { type: "radio", name: "memory_mode", value: mode, checked: settings.memory_mode === mode, "aria-describedby": "memory-error" });
      radio.addEventListener("change", async () => {
        if (!radio.checked) return;
        await save("memory_mode", mode, () => {
          const prev = memory.querySelector(`input[value="${memoryLast}"]`);
          if (prev) prev.checked = true;
        }, memoryError);
        if (radio.checked) memoryLast = mode;
      });
      return el("label", { class: "check" }, [radio, el("span", {}, label)]);
    }),
    memoryError,
  ]);

  // Music on / off.
  const musicError = errorLine("music-error");
  const musicBox = el("input", { type: "checkbox", name: "music_on", checked: settings.music_on, "aria-describedby": "music-error" });
  musicBox.addEventListener("change", () => save("music_on", musicBox.checked, () => (musicBox.checked = !musicBox.checked), musicError));
  const music = el("div", { class: "field" }, [el("label", { class: "check" }, [musicBox, el("span", {}, "Soft background music")]), musicError]);

  // Me settings rows only (prompt 5-A): sound effects and reduced motion, through the same allow-list.
  const toggle = (field, label) => {
    const err = errorLine(`${field}-error`);
    const box = el("input", { type: "checkbox", name: field, checked: settings[field], "aria-describedby": `${field}-error` });
    box.addEventListener("change", () => save(field, box.checked, () => (box.checked = !box.checked), err));
    return el("div", { class: "field" }, [el("label", { class: "check" }, [box, el("span", {}, label)]), err]);
  };
  const meOnly = first ? [] : [toggle("sfx_on", "Sound effects (stork sounds)"), toggle("reduced_motion", "Reduced motion (BOBO and the stork stay still)")];

  return [
    el("p", {}, first ? "Set things up the way you like. You can change these any time in Me." : "Changes save as soon as you make them."),
    reminders,
    quiet,
    memory,
    music,
    ...meOnly,
    status,
    el("div", { class: "actions" }, el("a", { class: "btn primary", href: first ? "/home" : "/me" }, first ? "Enter BOBO's world" : "Done")),
  ];
}
