// Home: your own one-time reminders, under "How are you feeling?" (team decision, 5 Dec 2026).
// Add one with a name, date and time; it waits here, then at its time BOBO asks on the phone (🔔, Up next) and the
// watch with Done / Not yet / Later. Once answered, or when its day ends, it moves to Past reminders under the 🔔.
// Data: GET /api/reminders (custom.upcoming), POST /api/reminders, DELETE /api/reminders/custom/:id. Own rows only.
// Built once per Home visit and kept across Home's redraws, so a half-typed reminder is never wiped.
import { config } from "../config.js";
import { copy } from "../copy.js";
import { el } from "../dom.js";
import { addDays, dayWord, localDay, localHm, nextHour } from "../reminder_rules.js";

export function myReminders({ api, store, toast }) {
  const t = copy.myReminders;
  const tz = () => store.state.model?.settings?.timezone;
  const nowMs = () => Date.now() + (store.state.model?.clock_offset_ms ?? 0); // BOBO's clock (demo fast-forward)
  let list = null; // upcoming (due ones included), or null while loading
  let limits = null; // from GET /api/reminders (custom.limits): the server owns these numbers

  const label = el("input", { id: "my-rem-label", name: "label", required: true, autocomplete: "off" });
  const whatLabel = el("label", { for: "my-rem-label" }, t.what(null));
  const date = el("input", { id: "my-rem-date", name: "date", type: "date", required: true });
  const time = el("input", { id: "my-rem-time", name: "time", type: "time", required: true });
  const error = el("p", { class: "form-error", role: "alert", hidden: true });
  const save = el("button", { class: "btn primary", type: "submit" }, t.save);
  const form = el("form", { class: "form my-rem-form", id: "my-rem-form", novalidate: true, hidden: true, "aria-label": t.addLabel }, [
    el("div", { class: "field" }, [whatLabel, label]),
    el("div", { class: "my-rem-when" }, [
      el("div", { class: "field" }, [el("label", { for: "my-rem-date" }, t.date), date]),
      el("div", { class: "field" }, [el("label", { for: "my-rem-time" }, t.time), time]),
    ]),
    error,
    el("div", { class: "actions" }, [save, el("button", { class: "btn", type: "button", onclick: () => close() }, t.cancel)]),
  ]);
  const addBtn = el("button", { class: "btn btn-s my-rem-add", type: "button", "aria-expanded": "false", "aria-controls": "my-rem-form", onclick: () => (form.hidden ? open() : close()) }, t.add);
  const items = el("ul", { class: "my-rem-list", "aria-labelledby": "my-rem-title" });
  const empty = el("p", { class: "hint my-rem-empty" }, t.empty);
  const full = el("p", { class: "hint my-rem-full", hidden: true });
  const node = el("section", { class: "card my-reminders", "aria-labelledby": "my-rem-title" }, [
    el("div", { class: "sec-row" }, [el("h2", { class: "sec", id: "my-rem-title" }, t.title), addBtn]),
    empty, // the helper line sits above the fields, not under Save (UX review, 5 Dec 2026)
    form,
    items,
    full,
  ]);

  const fail = (message) => { error.textContent = message; error.hidden = false; };
  function open() {
    const start = nextHour(nowMs(), tz());
    const today = localDay(nowMs(), tz());
    date.value = start.date;
    date.min = today;
    if (limits) date.max = addDays(today, limits.days_ahead);
    time.value = start.time;
    error.hidden = true;
    form.hidden = false;
    addBtn.setAttribute("aria-expanded", "true");
    addBtn.hidden = true; // the form has its own Cancel; a second button did nothing visible (UX review, 5 Dec 2026)
    label.focus();
  }
  function close() {
    form.hidden = true;
    label.value = "";
    error.hidden = true;
    addBtn.setAttribute("aria-expanded", "false");
    addBtn.hidden = false;
    addBtn.focus();
  }
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = label.value.trim();
    if (!name) { fail(t.needLabel); return label.focus(); }
    save.disabled = true;
    try {
      await api.addReminder(name, date.value, time.value);
      toast?.(t.saved(name));
      close();
      await load();
    } catch (err) {
      fail(err?.status ? err.message : copy.errors.connect);
    } finally {
      save.disabled = false;
    }
  });

  function whenText(r) {
    const at = Date.parse(r.remind_at);
    const day = localDay(at, tz());
    const word = dayWord(day, localDay(nowMs(), tz()));
    const dayText = word ? t[word] : t.day(at, tz());
    return t.when(dayText, localHm(at, tz()));
  }
  async function remove(button, r) {
    button.disabled = true;
    try {
      await api.deleteCustomReminder(r.id);
      toast?.(t.removed);
      if (r.due) await store.load({ userId: store.state.model?.user?.id }); // a waiting one also leaves 🔔, Up next, the watch
      await load();
    } catch (err) {
      button.disabled = false;
      toast?.(err?.status ? err.message : copy.errors.connect);
    }
  }
  function draw() {
    if (list == null) return;
    items.replaceChildren(...list.map((r) => el("li", { class: `my-rem${r.due ? " due" : ""}` }, [
      el("div", { class: "my-rem-text" }, [
        el("b", {}, r.label),
        el("small", { class: "hint" }, [whenText(r), r.due ? el("span", { class: "pill my-rem-now" }, t.now) : null]),
      ]),
      el("button", { class: "btn btn-g my-rem-remove", type: "button", "aria-label": t.removeLabel(r.label), onclick: (e) => remove(e.currentTarget, r) }, t.remove),
    ])));
    empty.hidden = list.length > 0;
    if (limits) {
      label.maxLength = limits.label_max;
      whatLabel.textContent = t.what(limits.label_max);
      const atMax = list.length >= limits.max_active;
      addBtn.disabled = atMax && form.hidden;
      full.textContent = t.full(limits.max_active);
      full.hidden = !atMax;
    }
  }
  async function load() {
    try {
      const custom = (await api.reminders()).custom;
      list = custom?.upcoming ?? [];
      limits = custom?.limits ?? limits;
    } catch {
      list ??= [];
    }
    draw();
  }

  // In sync with the watch and a second device: reload when a reminder is answered or becomes due anywhere.
  const dueKey = () => (store.state.model?.reminders_due ?? []).filter((r) => r.type === "custom").map((r) => r.id).join(",");
  let lastKey = dueKey();
  // "Today" / "Tomorrow" follow BOBO's clock: redraw when its day changes (demo fast-forward, or midnight passing).
  let lastDay = localDay(nowMs(), tz());
  const dayCheck = () => {
    const day = localDay(nowMs(), tz());
    if (day !== lastDay) { lastDay = day; draw(); }
  };
  const unsubscribe = store.subscribe(() => {
    const k = dueKey();
    if (k !== lastKey) { lastKey = k; lastDay = localDay(nowMs(), tz()); load(); }
    else dayCheck();
  });
  const dayTimer = setInterval(dayCheck, config.dayCheckMs); // midnight passing with nothing else changing
  const onSync = () => load();
  document.addEventListener("bobo:sync", onSync);
  load();
  return { node, stop: () => { unsubscribe(); clearInterval(dayTimer); document.removeEventListener("bobo:sync", onSync); } };
}
