// S10 Safety mode (prompt 5-A; PRD F12, §12 safety script + crisis card; App Flow S10, Journey 11, decision 2).
// Opened by Need help on every screen, or when the chat server returns safety mode. It shows straight away:
// no AI call, nothing to type, the crisis numbers are bundled in the app, so it works offline and signed out.
//   1. Calm full screen, BOBO 09 relieved and still, music off.
//   2. "Are you safe right now?" Yes / No / Not sure → the crisis card (999 first for No), tap-to-call.
//   3. "Message a friend I trust": a short message the user copies or shares and sends themselves.
//   4. HP frozen: the server sets the 72 h shield (POST /api/safety/start; failures are ignored, e.g. offline).
//   5. It closes only through "I'm okay to continue" (POST /api/safety/resume).
import { copy } from "../copy.js";
import { api } from "../api.js";
import { el } from "../dom.js";
import { crisisOrder } from "../safety_rules.js";
import { petImage } from "./pet_figure.js";

let dialog = null;

export function crisisList(answer) {
  return el("ul", { class: "plain-list crisis-lines", "aria-label": copy.safety.lines },
    crisisOrder(answer).map((line) =>
      // The hours sit inside their own button, under the name; the number on the right (yj, 5 Dec 2026). 999 is always red.
      el("li", {}, [
        el("a", { class: `btn crisis-call${line.tel === "999" ? " is-emergency" : ""}`, href: `tel:${line.tel}` }, [
          el("span", { class: "cl-name" }, copy.safety.line(line.name)),
          el("span", { class: "cl-hours" }, copy.safety.hours(line.hours)),
          el("strong", { class: "cl-tel" }, line.display),
        ]),
      ]),
    ),
  );
}

function friendMessage() {
  const box = el("textarea", { id: "friend-message", rows: 3, "aria-describedby": "friend-hint" });
  box.value = copy.safety.friendMessage;
  const status = el("p", { class: "hint", role: "status" });
  const copyBtn = el("button", { class: "btn", type: "button" }, copy.safety.copyMessage);
  copyBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(box.value);
      status.textContent = copy.safety.copied;
    } catch {
      box.select();
      status.textContent = copy.safety.copyFailed;
    }
  });
  const parts = [
    el("label", { for: "friend-message" }, copy.safety.yourMessage),
    box,
    el("p", { class: "hint", id: "friend-hint" }, copy.safety.friendHint),
    el("div", { class: "actions" }, [copyBtn]),
    status,
  ];
  if (navigator.share) {
    const share = el("button", { class: "btn", type: "button" }, copy.safety.sendWith);
    share.addEventListener("click", () => navigator.share({ text: box.value }).catch(() => {}));
    parts[3].append(share);
  }
  return el("section", { class: "friend-message", "aria-label": copy.safety.friend }, parts);
}

function build({ fromChat, onClose }) {
  const answerArea = el("div", { class: "safety-answer", "aria-live": "polite" });
  // 4 Dec: Yes → a warm line and the lines folded; No → 999 as the main button on top; Not sure → the list.
  const showAnswer = (answer, btn) => {
    for (const b of btn.parentElement.children) b.setAttribute("aria-pressed", String(b === btn));
    if (answer === "Yes") {
      answerArea.replaceChildren(
        el("p", {}, copy.safety.glad),
        el("details", { class: "safety-lines" }, [el("summary", {}, copy.safety.lines), crisisList(answer)]),
      );
      return;
    }
    answerArea.replaceChildren(
      answer === "No" ? el("p", { class: "safety-danger" }, el("strong", {}, copy.safety.danger)) : el("p", {}, copy.safety.trusted),
      crisisList(answer),
    );
    const first = answerArea.querySelector(".crisis-call");
    if (answer === "No") first?.classList.add("primary");
    first?.focus();
  };
  const friendArea = el("div");
  const friendBtn = el("button", { class: "btn", type: "button", "aria-expanded": "false" }, copy.safety.friend);
  friendBtn.addEventListener("click", () => {
    friendArea.replaceChildren(friendMessage());
    friendBtn.setAttribute("aria-expanded", "true");
    friendArea.querySelector("textarea")?.focus();
  });
  const leave = el("button", { class: "btn primary", type: "button" }, copy.safety.leave);
  leave.addEventListener("click", onClose);

  const d = el("dialog", { class: "safety-screen", "aria-labelledby": "safety-title", "aria-describedby": "safety-intro" }, [
    petImage({ emote: 9, still: true }), // 09 relieved, no animation (PRD §12 step 1)
    el("p", { id: "safety-intro" }, fromChat ? copy.safety.fromChat : copy.safety.fromHelp),
    el("h2", { id: "safety-title", tabindex: "-1" }, copy.safety.question), // takes focus on open (no button looks picked)
    el("div", { class: "safety-answers", role: "group", "aria-label": copy.safety.question },
      copy.safety.answers.map((a) => el("button", { class: "btn", type: "button", "aria-pressed": "false", onclick: (e) => showAnswer(a, e.currentTarget) }, a))),
    answerArea,
    friendBtn,
    friendArea,
    el("p", { class: "hint" }, copy.safety.notice),
    el("div", { class: "actions" }, leave),
  ]);
  // Leaving is only by choice (PRD §12 step 5): Escape doesn't close it.
  d.addEventListener("cancel", (e) => e.preventDefault());
  return d;
}

/**
 * Open S10 over whatever is on screen. `fromChat`: the chat server already turned safety mode on.
 * `signedOut`: nobody is signed in, so there is no shield to set and no call is made.
 * Focus returns to `opener` (Need help) when the user chooses "I'm okay to continue".
 */
export function openCrisisCard(opener, { fromChat = false, signedOut = false } = {}) {
  if (dialog?.open) return;
  document.documentElement.dataset.safety = "true"; // music.js stops the music (PRD §12 step 1)
  document.dispatchEvent(new CustomEvent("bobo:safety", { detail: { on: true } }));
  const close = () => {
    dialog.close();
    dialog.remove();
    dialog = null;
    delete document.documentElement.dataset.safety;
    document.dispatchEvent(new CustomEvent("bobo:safety", { detail: { on: false } }));
    if (!signedOut) api.safetyResume().catch(() => {}); // offline: nothing to resume
    opener?.focus();
  };
  dialog = build({ fromChat, onClose: close });
  document.body.append(dialog);
  dialog.showModal();
  // 7 Dec 2026: focus the question, not Yes: a focus ring on Yes looked like a second frame, as if Yes were chosen.
  // Screen readers still start at "Are you safe right now?"; Tab goes to Yes / No / Not sure.
  dialog.querySelector("#safety-title")?.focus();
  // HP frozen for 72 h on the server. Never waited for: the screen already works offline.
  if (!fromChat && !signedOut) api.safetyStart().catch(() => {});
}
