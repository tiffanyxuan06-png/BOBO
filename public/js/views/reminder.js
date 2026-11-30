// S7 Reminder card (prompt 4-A; PRD F03; App Flow S7, Journey 3). Opened from the Home banner or the 🔔.
// Shows every waiting reminder; each has the 4 replies: Done / Not yet / Remind me later ▾ / Chat with BOBO.
// Unstyled on purpose: the design teammate owns the look.
import { el } from "../dom.js";
import { doneLabel, LATER_CHOICES, REMINDER_COPY } from "../reminder_rules.js";

export function renderReminder({ store, navigate, toast, state }) {
  const root = el("div", { class: "reminders" });

  function busy(card, on) {
    for (const b of card.querySelectorAll("button")) b.disabled = on;
    card.toggleAttribute("aria-busy", on);
  }
  function showError(card, message) {
    const box = card.querySelector(".form-error");
    box.textContent = message;
    box.hidden = false;
  }

  async function reply(card, reminder, kind, minutes) {
    busy(card, true);
    const r = await store.respondReminder(reminder.type, kind, minutes);
    busy(card, false);
    if (r?.error) return showError(card, r.error);
    if (kind === "later") {
      toast?.(REMINDER_COPY.snoozed(minutes));
      return navigate("/home", { replace: true });
    }
    if (kind === "chat") return navigate("/chat"); // the server puts this reminder into BOBO's context
    if (kind === "done") {
      if (r.open) return navigate(r.open); // the check-in reminder opens S5
      toast?.("Saved");
      return navigate("/home", { replace: true });
    }
    if (kind === "not_yet" && r.follow_up) showFollowUp(card, reminder, r.follow_up);
  }

  // "Not yet" → one follow-up question and a smaller step (PRD F03; App Flow Journey 3).
  function showFollowUp(card, reminder, followUp) {
    const answer = el("p", { class: "follow-up-answer", "aria-live": "polite" });
    const nextStep = el("div", { class: "actions" });
    const options = el("div", { class: "actions", role: "group", "aria-label": followUp.question }, followUp.options.map((o) =>
      el("button", { class: "btn", type: "button", onclick: () => {
        answer.textContent = o.text;
        nextStep.replaceChildren(...stepButtons(card, reminder, o.action));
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

  function stepButtons(card, reminder, action) {
    const close = el("a", { class: "btn", href: "/home" }, "Close");
    if (!action) return [close];
    if (action.kind === "later") {
      return [el("button", { class: "btn primary", type: "button", onclick: () => reply(card, reminder, "later", action.minutes) }, action.label), close];
    }
    // A smaller step, e.g. "Log a glass of water" (the quick log rules apply: HP once per 3 h).
    return [el("button", { class: "btn primary", type: "button", onclick: async () => {
      busy(card, true);
      const r = await store.log(action.type);
      busy(card, false);
      if (r?.error) return showError(card, r.error);
      toast?.(r?.queued ? "Saved. It will sync when you're back online." : "Saved");
      navigate("/home", { replace: true });
    } }, action.label), close];
  }

  function card(reminder) {
    const laterMenu = el("div", { class: "actions later-choices", role: "group", "aria-label": "Remind me in", hidden: true });
    const laterBtn = el("button", { class: "btn", type: "button", "aria-expanded": "false" }, `${REMINDER_COPY.later} ▾`);
    const c = el("section", { class: "reminder-card", "aria-label": reminder.text });
    laterMenu.replaceChildren(...LATER_CHOICES.map((m) =>
      el("button", { class: "btn chip", type: "button", onclick: () => reply(c, reminder, "later", m) }, `${m} min`)));
    laterBtn.addEventListener("click", () => {
      const open = laterMenu.hidden;
      laterMenu.hidden = !open;
      laterBtn.setAttribute("aria-expanded", String(open));
      if (open) laterMenu.querySelector("button")?.focus();
    });
    c.append(
      el("p", { class: "reminder-text" }, reminder.text),
      el("div", { class: "actions" }, [
        el("button", { class: "btn primary", type: "button", onclick: () => reply(c, reminder, "done") }, doneLabel(reminder.type)),
        el("button", { class: "btn", type: "button", onclick: () => reply(c, reminder, "not_yet") }, REMINDER_COPY.notYet),
        laterBtn,
        laterMenu,
        el("button", { class: "btn", type: "button", onclick: () => reply(c, reminder, "chat") }, REMINDER_COPY.chat),
      ]),
      el("p", { class: "form-error", role: "alert", hidden: true }),
    );
    return c;
  }

  function draw() {
    const s = store.state;
    if (!s.model && s.loading) return root.replaceChildren(el("p", { class: "status", role: "status" }, "Loading…"));
    if (!s.model) {
      return root.replaceChildren(el("div", { class: "status", role: "alert" }, [
        el("p", {}, s.error ?? "Couldn't load reminders."),
        el("button", { class: "btn", type: "button", onclick: () => store.load({ userId: state.user?.id }) }, "Retry"),
      ]));
    }
    const due = s.model.reminders_due;
    root.replaceChildren(...(due.length ? due.map(card) : [el("p", { class: "empty" }, REMINDER_COPY.none), el("a", { class: "btn", href: "/home" }, "Back to Home")]));
  }

  // Draw once from the store; a reply re-renders by navigating, so an open follow-up isn't redrawn away.
  if (!store.state.model) store.load({ userId: state.user?.id }).then(draw);
  draw();
  return root;
}
