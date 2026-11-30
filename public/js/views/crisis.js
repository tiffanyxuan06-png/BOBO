// Basic S10 crisis card behind "Need help" (App Flow Journey 11, decision 2; PRD §12).
// Opens straight away from any screen: no AI call, nothing to type, numbers stored in the app so it
// works offline. BOBO shows 09 relieved, still. Phase 5 (prompt 5-A) completes safety mode
// (Yes / No / Not sure, message a friend, HP freeze, music off).
import { CRISIS_LINES } from "../crisis.js";
import { el } from "../dom.js";
import { petImage } from "./pet_figure.js";

let dialog = null;

function build() {
  const close = el("button", { class: "btn", type: "button", onclick: () => dialog.close() }, "Close");
  const d = el("dialog", { class: "sheet crisis-card", "aria-labelledby": "crisis-title", "aria-describedby": "crisis-intro" }, [
    el("h2", { id: "crisis-title" }, "You're not alone"),
    petImage({ emote: 9, still: true, size: "small" }),
    el("p", { id: "crisis-intro" }, "If you might be in danger right now, call 999. These lines in Malaysia are here to listen:"),
    el(
      "ul",
      { class: "plain-list crisis-lines" },
      CRISIS_LINES.map((line) =>
        el("li", {}, [
          el("a", { class: "btn crisis-call", href: `tel:${line.tel}` }, [`${line.name}: `, el("strong", {}, line.display)]),
          el("span", { class: "hint" }, ` ${line.hours}`),
        ]),
      ),
    ),
    el("p", { class: "hint" }, "BOBO is an AI, not a therapist or an emergency service."),
    el("div", { class: "actions" }, close),
  ]);
  return d;
}

/** Opens the crisis card over whatever screen is showing; focus returns to Need help on close. */
export function openCrisisCard(opener) {
  dialog ??= build();
  if (!dialog.isConnected) document.body.append(dialog);
  if (dialog.open) return;
  dialog.addEventListener("close", () => opener?.focus(), { once: true });
  dialog.showModal();
  dialog.querySelector(".crisis-call")?.focus();
}
