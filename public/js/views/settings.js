// S14 Settings and its pages S14a–g (UI · C47–C50, C53; App Flow §1 "S14", "S14a–g"). Opened from the Profile gear.
// Every change goes through settingsPatch (allow-list) → PATCH /api/settings, or its own route (reminders, data).
// A page is drawn only from the account's saved settings, never from the built-in defaults (debug pass B1).
import { assets } from "../assets.js";
import { config } from "../config.js";
import { copy } from "../copy.js";
import { el, pxIcon } from "../dom.js";
import { MEMORY_CHOICES, settingsPatch } from "../home_rules.js";
import { resetChat } from "./chat.js";
import { loadStatus } from "./load_status.js";
import { petImage } from "./pet_figure.js";
import { changePasswordCard } from "./password.js";

const t = copy.settings;

// ---------- Shared pieces ----------

/** A confirm popup. "No" comes first, is focused, and is the bigger button for Delete everything (decision 4). */
export function confirmDialog({ title, body, yes, no = t.no, onYes, everything = false }) {
  const error = el("p", { class: "form-error", role: "alert", hidden: true });
  const noBtn = el("button", { class: `btn${everything ? " primary btn-large" : ""}`, type: "button" }, no);
  const yesBtn = el("button", { class: "btn danger", type: "button" }, yes);
  const d = el("dialog", { class: "sheet", role: "alertdialog", "aria-labelledby": "confirm-title", "aria-describedby": "confirm-body" }, [
    el("h2", { id: "confirm-title" }, title),
    body,
    error,
    el("div", { class: "actions" }, [noBtn, yesBtn]),
  ]);
  noBtn.addEventListener("click", () => d.close());
  yesBtn.addEventListener("click", async () => {
    yesBtn.disabled = noBtn.disabled = true;
    yesBtn.setAttribute("aria-busy", "true");
    error.hidden = true;
    try {
      await onYes();
      d.close();
    } catch (err) {
      error.textContent = err?.status ? err.message : copy.errors.connect;
      error.hidden = false;
      yesBtn.disabled = noBtn.disabled = false;
      yesBtn.removeAttribute("aria-busy");
    }
  });
  d.addEventListener("close", () => d.remove());
  document.body.append(d);
  d.showModal();
  noBtn.focus();
  return d;
}

/** A switch row: label, optional hint, and a checkbox styled as a switch (role="switch"). */
export function switchRow({ name, label, hint, checked, disabled = false, onChange }) {
  const id = `sw-${name}`;
  const box = el("input", { type: "checkbox", role: "switch", class: "switch", id, name, checked, disabled, "aria-describedby": hint ? `${id}-hint` : null });
  box.addEventListener("change", () => onChange(box.checked, () => (box.checked = !box.checked)));
  return el("div", { class: "set-row" }, [
    el("label", { for: id, class: "set-row-text" }, [el("b", {}, label), hint ? el("small", { id: `${id}-hint` }, hint) : null]),
    box,
  ]);
}

const card = (title, rows) => el("section", { class: "set-card", "aria-label": title ?? null }, [title ? el("h2", { class: "set-head" }, title) : null, ...rows]);

/** Status line + error line, and save(field, value, revert) through the allow-list. */
function saver(ctx) {
  const status = el("p", { class: "save-status", role: "status", "aria-live": "polite" });
  const error = el("p", { class: "form-error", role: "alert", hidden: true });
  async function save(field, value, revert) {
    error.hidden = true;
    const patch = settingsPatch(field, value);
    if (!patch) {
      revert?.();
      error.textContent = t.invalid;
      error.hidden = false;
      return false;
    }
    status.textContent = copy.errors.saving;
    try {
      await ctx.api.settings(patch);
      status.textContent = t.saved;
      await ctx.store.load({ userId: ctx.state.user?.id });
      return true;
    } catch (err) {
      revert?.();
      status.textContent = "";
      error.textContent = err.status ? err.message : copy.errors.connect;
      error.hidden = false;
      return false;
    }
  }
  return { status, error, save };
}

/** Draws `build(model)` once the account's settings are loaded; loading / error states until then. */
function settingsPage(ctx, cls, build) {
  const { store, state, onLeave } = ctx;
  const root = el("div", { class: `settings-page ${cls}` });
  let built = false;
  const draw = () => {
    if (built) return;
    const m = store.state.model;
    if (!m) return root.replaceChildren(loadStatus({ store, state }, draw));
    built = true; // a page is built once; its own controls keep it current
    root.replaceChildren(...[].concat(build(m)).filter(Boolean));
  };
  onLeave(store.subscribe(draw));
  draw();
  if (!store.state.model) store.load({ userId: state.user?.id });
  return root;
}

// ---------- S14 Settings hub ----------

export function renderSettings(ctx) {
  const { api, store, state, signOutBlock } = ctx;
  const root = el("div", { class: "settings" });
  const extra = { devices: null };

  // Canvas Me board: each row has a coloured 36 px icon tile; the group name sits above its card.
  const ICON_TONE = { devices: "water", reminders: "meal", quiet: "rest", rest: "water", look: "rose", sound: "calm", memory: "rest", data: "busy", tutorial: "water", about: "meal", demo: "meal" };
  const tile = (key) => el("span", { class: `set-icon tone-${ICON_TONE[key]}`, "aria-hidden": "true" },
    key === "quiet" ? el("img", { src: assets.icons.quiet, alt: "" }) : pxIcon(assets.icons.viewBox, assets.icons[key] ?? assets.icons.gear));
  const row = (key, href, label, value) =>
    el("li", {}, el("a", { class: "set-link", href }, [tile(key), el("b", {}, label), value != null ? el("span", { class: "set-value" }, value) : null, el("span", { class: "chev", "aria-hidden": "true" }, t.chev)]));
  const group = (title, rows) => el("section", { class: "set-group" }, [
    el("h2", { class: "set-group-name" }, title),
    el("ul", { class: "set-list set-card" }, rows.filter(Boolean)),
  ]);

  function draw() {
    const m = store.state.model;
    if (!m) return root.replaceChildren(loadStatus({ store, state }, draw));
    const s = m.settings;
    const builtOn = Object.values(s.reminders).filter(Boolean).length;
    const quietOn = s.quiet_start !== s.quiet_end;
    const dot = store.state.colourDot
      ? [el("span", { class: "dot inline-dot", "aria-hidden": "true" }), el("span", { class: "visually-hidden" }, copy.app.newColour)]
      : null;
    root.replaceChildren(...[
      group(t.groups.care, [
        row("devices", "/settings/devices", t.rows.devices, extra.devices == null ? null : extra.devices ? t.watch : t.off),
        row("reminders", "/settings/reminders", t.rows.reminders, t.remindersOn(builtOn)),
        row("quiet", "/settings/quiet", t.rows.quiet, quietOn ? t.range(s.quiet_start, s.quiet_end) : t.off),
        row("rest", "/settings/rest", t.rows.rest, m.rest.active_until ? t.on : t.off),
      ]),
      group(t.groups.bobo, [
        row("look", "/settings/look", dot ? [t.rows.look, ...dot] : t.rows.look),
        row("sound", "/settings/sound", t.rows.sound),
      ]),
      group(t.groups.privacy, [
        row("memory", "/settings/memory", t.rows.memory, s.memory_mode === "off" ? t.off : t.on),
        row("data", "/settings/data", t.rows.data, t.dataValue),
      ]),
      group(t.groups.help, [
        row("tutorial", "/tutorial", t.rows.tutorial),
        row("about", "/settings/about", t.rows.about),
        state.is_demo ? row("demo", "/settings/demo", t.rows.demo) : null,
      ]),
      ...signOutBlock(),
    ].filter(Boolean));
  }

  ctx.onLeave(store.subscribe(draw));
  draw();
  store.load({ userId: state.user?.id });
  // Values that live outside /api/me: the simulated watch and the user's own reminders.
  api.devices().then((d) => { extra.devices = !!d.connected; draw(); }).catch(() => {});
  return root;
}

// ---------- S14a Reminders ----------

export function renderSetReminders(ctx) {
  const { api } = ctx;
  const root = el("div", { class: "settings-page set-reminders" });
  const error = el("p", { class: "form-error", role: "alert", hidden: true });
  const status = el("p", { class: "save-status", role: "status", "aria-live": "polite" });
  let data = null;
  let editing = null; // the reminder type whose times are open (one at a time)

  const fail = (err) => {
    status.textContent = "";
    error.textContent = err?.status ? err.message : copy.errors.connect;
    error.hidden = false;
  };
  async function run(fn, revert) {
    error.hidden = true;
    status.textContent = copy.errors.saving;
    try {
      await fn();
      status.textContent = t.saved;
      await load();
      ctx.store.load({ userId: ctx.state.user?.id });
    } catch (err) {
      revert?.();
      fail(err);
    }
  }

  async function load() {
    try {
      data = await api.reminders();
      draw();
    } catch (err) {
      root.replaceChildren(el("div", { class: "status", role: "alert" }, [
        el("p", {}, err?.status ? err.message : copy.errors.connect),
        el("button", { class: "btn primary", type: "button", onclick: load }, copy.app.tryAgain),
      ]));
    }
  }

  // Change a reminder's times (yj, 5 Dec 2026): PATCH /api/reminders/:type { times }; the server checks them and
  // sends the limit (times_max), so nothing here copies its rules. Saving reloads from the server.
  function timesEditor(type, label, saved) {
    let times = [...saved];
    const box = el("div", { class: "rem-edit", id: `rem-edit-${type}` });
    const paint = () => {
      const rows = times.map((v, i) => {
        const input = el("input", { type: "time", value: v, required: true, "aria-label": t.timeLabel(label, i + 1) });
        input.addEventListener("change", () => (times[i] = input.value));
        return el("div", { class: "rem-time" }, [
          input,
          el("button", { class: "rem-x", type: "button", disabled: times.length === 1, "aria-label": t.removeTime(v || t.timeLabel(label, i + 1)),
            onclick: () => { times.splice(i, 1); paint(); } }, "✕"),
        ]);
      });
      box.replaceChildren(
        el("p", { class: "hint" }, t.timesHint(data.times_max)),
        ...rows,
        times.length < data.times_max
          ? el("button", { class: "btn", type: "button", onclick: () => { times.push(""); paint(); box.querySelector(".rem-time:last-of-type input")?.focus(); } }, t.addTime)
          : null,
        el("div", { class: "actions" }, [
          el("button", { class: "btn primary", type: "button", onclick: () => {
            const next = times.filter(Boolean);
            run(async () => { await api.patchReminder(type, { times: next }); editing = null; });
          } }, t.timesSave),
          el("button", { class: "btn", type: "button", onclick: () => { editing = null; draw(); } }, t.timesCancel),
        ]),
      );
    };
    paint();
    return box;
  }

  function draw() {
    const built = Object.entries(t.reminderTypes).flatMap(([type, label]) => {
      const r = data.reminders[type] ?? { enabled: true, times: [] };
      const row = switchRow({
        name: `reminder-${type}`, label, hint: t.times(type, r.times), checked: r.enabled,
        onChange: (on, revert) => run(() => api.patchReminder(type, { enabled: on }), revert),
      });
      // The times line opens the editor; off reminders keep theirs but can't be changed until turned on.
      // The button sits beside the label, not inside it, so the switch's name stays just "Meals".
      const lab = row.querySelector("label");
      const hint = lab.querySelector("small");
      const open = editing === type;
      const text = hint?.textContent ?? "";
      hint?.remove();
      lab.className = "";
      const col = el("div", { class: "set-row-text" });
      lab.replaceWith(col);
      col.append(lab, el("button", {
        class: "rem-times-btn", type: "button", id: `sw-reminder-${type}-hint`, disabled: !r.enabled,
        "aria-expanded": String(open), "aria-controls": `rem-edit-${type}`, "aria-label": t.editTimesLabel(label, text),
        onclick: () => { editing = open ? null : type; draw(); },
      }, t.editTimes(text)));
      return open ? [row, timesEditor(type, label, r.times)] : [row];
    });
    // Your own reminders moved to Home as one-time reminders (team decision, 5 Dec 2026); this page keeps BOBO's own.
    root.replaceChildren(
      card(t.nudgesFor, built),
      card(t.lookTitle, [
        // Canvas SetReminders board (yj, 4 Dec 2026): a small reminder card with BOBO and the two buttons it really has.
        el("div", { class: "reminder-preview", "aria-hidden": "true" }, [
          el("p", { class: "reminder-preview-line" }, [petImage({ emote: 12, size: "small", still: true }), el("b", {}, t.preview)]),
          el("span", { class: "pill pill-done" }, t.done),
          el("span", { class: "pill" }, t.later),
        ]),
        el("p", { class: "hint" }, t.sameWords),
      ]),
      status,
      error,
    );
  }

  root.append(el("p", { class: "status", role: "status" }, copy.errors.loading));
  load();
  return root;
}

// ---------- S14b Quiet hours (delay rule stays: reminders wait until morning; C48) ----------

export function renderSetQuiet(ctx) {
  return settingsPage(ctx, "set-quiet", (m) => {
    const s = m.settings;
    const { status, error, save } = saver(ctx);
    let last = { start: s.quiet_start, end: s.quiet_end };
    const on = s.quiet_start !== s.quiet_end;

    const from = el("input", { id: "quiet-from", type: "time", value: on ? s.quiet_start : t.quietDefault.start, disabled: !on });
    const until = el("input", { id: "quiet-until", type: "time", value: on ? s.quiet_end : t.quietDefault.end, disabled: !on });
    const onTime = (input, field) => input.addEventListener("change", async () => {
      const ok = await save(field, input.value, () => (input.value = last[field === "quiet_start" ? "start" : "end"]));
      if (ok) last = { ...last, [field === "quiet_start" ? "start" : "end"]: input.value };
    });
    onTime(from, "quiet_start");
    onTime(until, "quiet_end");

    // Off = start and end the same (the server reads that as no quiet hours); On puts the times back.
    const master = switchRow({
      name: "quiet-on", label: t.quietTitle, checked: on,
      onChange: async (value, revert) => {
        const start = value ? from.value || t.quietDefault.start : from.value;
        const end = value ? until.value || t.quietDefault.end : from.value;
        try {
          error.hidden = true;
          await ctx.api.settings({ quiet_start: start, quiet_end: end });
          if (value) last = { start, end };
          from.disabled = until.disabled = !value;
          status.textContent = t.saved;
          ctx.store.load({ userId: ctx.state.user?.id });
        } catch (err) {
          revert();
          error.textContent = err.status ? err.message : copy.errors.connect;
          error.hidden = false;
        }
      },
    });

    let days = new Set(s.quiet_days);
    const dayButtons = config.quietDays.map((d) => {
      const b = el("button", { class: "day-chip", type: "button", "aria-pressed": String(days.has(d)), "aria-label": t.dayNames[d] }, t.dayLetters[d]);
      b.addEventListener("click", async () => {
        const next = new Set(days);
        next.has(d) ? next.delete(d) : next.add(d);
        const ok = await save("quiet_days", [...next]);
        if (!ok) return;
        days = next;
        b.setAttribute("aria-pressed", String(days.has(d)));
      });
      return b;
    });

    return [
      // Canvas SetQuiet board (yj, 4 Dec 2026): sleeping BOBO beside the intro; the note sits in a dashed box.
      el("div", { class: "quiet-intro" }, [petImage({ emote: 24, size: "small", still: true }), el("p", { class: "intro" }, t.quietIntro)]),
      card(null, [
        master,
        el("div", { class: "time-pair" }, [
          el("div", { class: "field" }, [el("label", { for: "quiet-from" }, t.from), from]),
          el("div", { class: "field" }, [el("label", { for: "quiet-until" }, t.until), until]),
        ]),
        el("fieldset", { class: "field" }, [el("legend", {}, t.onDays), el("div", { class: "day-chips" }, dayButtons)]),
      ]),
      card(null, [
        switchRow({ name: "quiet_hugs_through", label: t.hugsThrough, hint: t.hugsHint, checked: s.quiet_hugs_through, onChange: (v, r) => save("quiet_hugs_through", v, r) }),
        switchRow({ name: "follow_focus", label: t.focus, hint: t.focusHint, checked: s.follow_focus, onChange: (v, r) => save("follow_focus", v, r) }),
      ]),
      el("p", { class: "hint quiet-note" }, t.quietNote),
      status,
      error,
    ];
  });
}

// ---------- S14e Music, sound & motion ----------

export function renderSetSound(ctx) {
  return settingsPage(ctx, "set-sound", (m) => {
    const s = m.settings;
    const { status, error, save } = saver(ctx);
    const sw = (field, label, hint) => switchRow({ name: field, label, hint, checked: s[field], onChange: (v, r) => save(field, v, r) });
    return [
      card(t.sound, [sw("music_on", t.music, t.musicHint), sw("sfx_on", t.sfx, t.sfxHint), sw("haptics_on", t.haptics, t.hapticsHint)]),
      card(t.motion, [sw("reduced_motion", t.reduceMotion, t.reduceMotionHint), sw("petals_on", t.petals, t.petalsHint)]),
      el("a", { class: "btn btn-s stork-again", href: "/stork?replay=1" }, t.storkAgain),
      status,
      error,
    ];
  });
}

// ---------- S14f Memory mode ----------

export function renderSetMemory(ctx) {
  return settingsPage(ctx, "set-memory", (m) => {
    const { status, error, save } = saver(ctx);
    let current = m.settings.memory_mode === "manual" ? "ask" : m.settings.memory_mode;
    const choices = MEMORY_CHOICES.map(({ mode, label, hint }) => {
      const id = `memory-${mode}`;
      const radio = el("input", { type: "radio", id, name: "memory_mode", value: mode, checked: mode === current, "aria-describedby": `${id}-hint` });
      radio.addEventListener("change", async () => {
        if (!radio.checked) return;
        const ok = await save("memory_mode", mode, () => {
          const prev = document.getElementById(`memory-${current}`);
          if (prev) prev.checked = true;
        });
        if (ok) current = mode;
      });
      return el("div", { class: "choice" }, [radio, el("label", { for: id }, [el("b", {}, label), el("small", { id: `${id}-hint` }, hint)])]);
    });
    return [
      el("p", { class: "intro" }, t.memoryIntro),
      el("fieldset", { class: "set-card field" }, [el("legend", { class: "set-head" }, t.memoryLegend), ...choices]),
      el("a", { class: "btn", href: "/memories" }, t.seeMemories),
      el("p", { class: "hint" }, t.memoryNote),
      status,
      error,
    ];
  });
}

// ---------- S14g Your data ----------

export function renderSetData(ctx) {
  const { state, api, toast, signedOut } = ctx;
  const isDemo = !!state.is_demo;

  const action = (label, hint, onclick, { danger = false, disabled = false, describedBy } = {}) =>
    el("div", { class: "set-row" }, [
      el("div", { class: "set-row-text" }, [el("b", {}, label), el("small", {}, hint)]),
      el("button", { class: `btn${danger ? " danger" : ""}`, type: "button", disabled, "aria-describedby": describedBy ?? null, onclick }, label),
    ]);

  const deletePart = (scope) => {
    const d = copy.me.deletePart[scope];
    return action(t.deleteRows[scope].label, t.deleteRows[scope].hint, () => confirmDialog({
      title: d.label, body: el("p", { id: "confirm-body" }, d.question), yes: t.yes,
      onYes: async () => {
        await api.deleteData(scope);
        if (scope === "chats") resetChat();
        toast(d.done);
      },
    }), { danger: true });
  };

  const account = action(t.deleteRows.all.label, t.deleteRows.all.hint, () => confirmDialog({
    title: copy.me.deleteAll,
    body: el("div", { id: "confirm-body" }, [
      el("p", {}, copy.me.deleteEverything.question),
      el("p", {}, copy.me.deleteEverything.goes),
      el("ul", { class: "plain-list" }, copy.me.deleteEverything.items.map((i) => el("li", {}, i))),
    ]),
    yes: copy.me.deleteEverything.yes,
    no: copy.me.deleteEverything.no,
    everything: true,
    onYes: async () => {
      await api.deleteData("all");
      signedOut();
    },
  }), { danger: true, disabled: isDemo, describedBy: isDemo ? "demo-locked" : null });

  return el("div", { class: "settings-page set-data" }, [
    card(t.keepCopy, [
      el("div", { class: "set-row" }, [
        el("div", { class: "set-row-text" }, [el("b", {}, t.download), el("small", {}, t.downloadHint)]),
        // The server sends it as an attachment (Content-Disposition), own rows only.
        el("a", { class: "btn", href: "/api/data/export", download: config.exportFile }, t.download),
      ]),
    ]),
    changePasswordCard({ api, toast, isDemo }),
    card(t.deleteTitle, [
      deletePart("chats"),
      deletePart("memories"),
      account,
      isDemo ? el("p", { class: "hint", id: "demo-locked" }, copy.me.deleteEverything.demoLocked) : null,
    ].filter(Boolean)),
    el("p", { class: "hint" }, t.dataNote),
  ]);
}
