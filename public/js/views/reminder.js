// S7 Reminder card (prompt 4-A; PRD F03; App Flow S7, Journey 3). Opened from the Home banner or the 🔔.
// Shows every waiting reminder; each has the 4 replies: Done / Not yet / Later ▾ / Chat with BOBO (Home has no Chat).
// The same card also sits in Home's dialogue box under BOBO (Concept F), with the design's shorter labels.
import { loadStatus } from "./load_status.js";
import { copy } from "../copy.js";
import { el } from "../dom.js";
import { doneLabel, LATER_CHOICES } from "../reminder_rules.js";

/**
 * One reminder with its 4 replies. Shared by S7 and the Home dialogue box, so both make exactly the
 * same store calls. `labels` only changes the words on the buttons ({ done, later }), never what they do.
 * Home's "Up next" card (UI/UX canvas) also passes { head, icon } for its "Up next · 12:30" line and
 * { chat: false }: its card shows 3 replies; the 🔔 list (S7) keeps all 4.
 */
export function reminderCard(reminder, { store, navigate, toast }, labels = {}) {
  function busy(card, on) {
    for (const b of card.querySelectorAll("button")) b.disabled = on;
    card.toggleAttribute("aria-busy", on);
  }
  function showError(card, message) {
    const box = card.querySelector(".form-error");
    box.textContent = message;
    box.hidden = false;
  }

  async function reply(card, kind, minutes) {
    busy(card, true);
    const r = await store.respondReminder(reminder.type, kind, minutes, reminder.id ?? null);
    busy(card, false);
    if (r?.error) return showError(card, r.error);
    if (kind === "later") {
      toast?.(copy.reminder.snoozed(minutes));
      return navigate("/home", { replace: true });
    }
    if (kind === "chat") return navigate("/chat"); // the server puts this reminder into BOBO's context
    if (kind === "done") {
      if (r.open) return navigate(r.open); // the check-in reminder opens S5
      // Like Quick log: "Meal logged · +20 energy" from the server's log; reminders with no log keep "Saved".
      toast?.(r.log ? copy.log.logged(r.log.type, r.log.hp_given) : copy.reminder.saved);
      return navigate("/home", { replace: true });
    }
    if (kind === "not_yet" && r.follow_up) showFollowUp(card, r.follow_up);
  }

  // "Not yet" → one follow-up question and a smaller step (PRD F03; App Flow Journey 3).
  function showFollowUp(card, followUp) {
    card.setAttribute("data-follow-up", ""); // Home keeps this card on screen while it is open
    const answer = el("p", { class: "follow-up-answer", "aria-live": "polite" });
    const nextStep = el("div", { class: "actions" });
    const options = el("div", { class: "actions", role: "group", "aria-label": followUp.question }, followUp.options.map((o) =>
      el("button", { class: "btn", type: "button", onclick: () => {
        answer.textContent = o.text;
        nextStep.replaceChildren(...stepButtons(card, o.action));
      } }, o.label)));
    card.replaceChildren(
      el("p", { class: "reminder-text" }, followUp.question),
      options,
      answer,
      nextStep,
      el("p", { class: "form-error", role: "alert", hidden: true }),
    );
    options.querySelector("button")?.focus();
  }

  function stepButtons(card, action) {
    // On Home the link is already the current address, so Close redraws Home itself.
    const close = el("a", { class: "btn", href: "/home", onclick: (e) => { e.preventDefault(); navigate("/home", { replace: true }); } }, copy.reminder.close);
    if (!action) return [close];
    if (action.kind === "later") {
      return [el("button", { class: "btn primary", type: "button", onclick: () => reply(card, "later", action.minutes) }, action.label), close];
    }
    // A smaller step, e.g. "Log a glass of water" (the quick log rules apply: HP once per 3 h).
    return [el("button", { class: "btn primary", type: "button", onclick: async () => {
      busy(card, true);
      const r = await store.log(action.type);
      busy(card, false);
      if (r?.error) return showError(card, r.error);
      toast?.(r?.queued ? copy.reminder.savedOffline : copy.reminder.saved);
      navigate("/home", { replace: true });
    } }, action.label), close];
  }

  const laterMenu = el("div", { class: "actions later-choices", role: "group", "aria-label": copy.reminder.laterGroup, hidden: true });
  const laterBtn = el("button", { class: "btn", type: "button", "aria-expanded": "false" }, copy.reminder.laterMenu(labels.later ?? copy.reminder.later));
  const c = el("section", { class: "reminder-card", "aria-label": reminder.text });
  laterMenu.replaceChildren(...LATER_CHOICES.map((m) =>
    el("button", { class: "btn chip", type: "button", onclick: () => reply(c, "later", m) }, copy.reminder.minutes(m))));
  laterBtn.addEventListener("click", () => {
    const open = laterMenu.hidden;
    laterMenu.hidden = !open;
    laterBtn.setAttribute("aria-expanded", String(open));
    if (open) laterMenu.querySelector("button")?.focus();
  });
  const text = el("p", { class: "reminder-text" }, reminder.text);
  c.append(
    labels.head
      ? el("div", { class: "up-head" }, [
          labels.icon ? el("span", { class: "up-icon", "aria-hidden": "true" }, labels.icon) : null,
          el("div", {}, [el("p", { class: "lbl" }, labels.head), text]),
        ])
      : text,
    el("div", { class: "actions" }, [
      el("button", { class: "btn primary", type: "button", onclick: () => reply(c, "done") }, labels.done ?? doneLabel(reminder.type)),
      el("button", { class: "btn", type: "button", onclick: () => reply(c, "not_yet") }, copy.reminder.notYet),
      laterBtn,
      laterMenu,
      // Your own reminders have no Chat reply (the server takes Done / Not yet / Later for them).
      labels.chat === false || reminder.type === "custom" ? null : el("button", { class: "btn", type: "button", onclick: () => reply(c, "chat") }, copy.reminder.chat),
    ]),
    el("p", { class: "form-error", role: "alert", hidden: true }),
  );
  return c;
}

export function renderReminder({ api, store, navigate, toast, state }) {
  const root = el("div", { class: "reminders" });
  // Past reminders (one-time, 5 Dec): answered ones and ones whose day ended, newest first. Kept across redraws.
  const pastList = el("ul", { class: "list past-reminders", "aria-labelledby": "past-title" });
  const pastNone = el("p", { class: "hint" }, copy.reminder.pastNone);
  const past = el("section", { class: "past-section", "aria-labelledby": "past-title" }, [
    el("h2", { class: "sec", id: "past-title" }, copy.reminder.pastTitle), pastList, pastNone,
  ]);
  const tz = () => store.state.model?.settings?.timezone;
  const when = (iso) => copy.reminder.pastWhen(Date.parse(iso), tz());
  async function loadPast() {
    let history = [];
    try { history = (await api.reminders()).custom?.history ?? []; } catch { /* the waiting ones above still work */ }
    pastList.replaceChildren(...history.map((h) => el("li", { class: `past-reminder outcome-${h.outcome}` }, [
      el("div", {}, [el("b", {}, h.label), el("small", { class: "hint" }, copy.reminder.pastLine(when(h.remind_at), copy.reminder.outcomes[h.outcome] ?? h.outcome))]),
      el("button", { class: "btn btn-g", type: "button", "aria-label": copy.reminder.removeLabel(h.label), onclick: async (e) => {
        e.currentTarget.disabled = true;
        try { await api.deleteCustomReminder(h.id); } catch (err) { toast?.(err?.status ? err.message : copy.errors.connect); }
        loadPast();
      } }, copy.reminder.remove),
    ])));
    pastNone.hidden = history.length > 0;
    pastList.hidden = history.length === 0; // an empty list still drew its frame as a bar (UX review, 5 Dec)
  }

  function draw() {
    const m = store.state.model;
    if (!m) return root.replaceChildren(loadStatus({ store, state }, draw));
    const due = m.reminders_due;
    // 4 Dec: the next reminder with its buttons; the others as a short list, each opening its own buttons on a tap.
    const [next, ...rest] = due;
    root.replaceChildren(...(due.length
      ? [
          reminderCard(next, { store, navigate, toast }),
          rest.length ? el("h2", { class: "sec" }, copy.reminder.alsoWaiting(rest.length)) : null,
          ...rest.map((r) => el("details", { class: "card reminder-more" }, [el("summary", {}, r.text), reminderCard(r, { store, navigate, toast })])),
        ].filter(Boolean)
      : [el("p", { class: "empty" }, copy.reminder.none), el("a", { class: "btn", href: "/home" }, copy.reminder.backHome)]), past);
  }

  // Draw once from the store; a reply re-renders by navigating, so an open follow-up isn't redrawn away.
  if (!store.state.model) store.load({ userId: state.user?.id }).then(draw);
  draw();
  loadPast();
  return root;
}
