// S6 Quick log (App Flow §3: "Saves a log; HP and growth update; matching quest completes" → S4).
// Optimistic: the tap goes straight back to Home, where BOBO already shows 11 eating / 12 drinking;
// the server reply then sets HP, growth and quests (store.js). Offline taps are queued.
import { el } from "../dom.js";
import { LOG_BUTTONS } from "../home_rules.js";

export function renderLog(ctx) {
  const { store, navigate, toast } = ctx;
  const preselected = new URLSearchParams(location.search).get("type");

  const buttons = LOG_BUTTONS.map(({ type, label }) =>
    el(
      "button",
      {
        class: `btn log-btn${type === preselected ? " primary" : ""}`,
        type: "button",
        "aria-describedby": type === preselected ? "log-quest-hint" : null,
        onclick: () => {
          const pending = store.log(type);
          toast("Saved");
          navigate("/home");
          pending.then((r) => {
            if (r?.error) toast(r.error);
          });
        },
      },
      label,
    ),
  );

  const root = el("div", { class: "quick-log" }, [
    el("p", {}, "What did you do? One tap saves it."),
    preselected ? el("p", { class: "hint", id: "log-quest-hint" }, "This one completes your quest.") : null,
    el("div", { class: "log-grid" }, buttons),
  ]);
  queueMicrotask(() => buttons.find((b) => b.classList.contains("primary"))?.focus());
  return root;
}
