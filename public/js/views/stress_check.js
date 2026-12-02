// S17 1-tap stress check sheet (prompt 4-B; PRD F13; App Flow S17, Journey 5). Opens over any screen when
// /api/me says stress_check_due. Every answer counts toward 3 a day; closing the sheet counts as Not now.
// calm / stressed are saved as the user's own mood (intensity 3); "stressed" never starts the shield.
// "stressed" OFFERS the hard-day nudge (S19, prompt 4-D) after the sheet closes; nothing is sent without a tick.
import { config } from "../config.js";
import { copy } from "../copy.js";
import { el } from "../dom.js";
import { breathePhase } from "../body_rules.js";
import { petImage } from "./pet_figure.js";
import { openHardDaySheet } from "./care_circle.js";

let open = false;
let closedAt = 0; // a failed "Not now" (e.g. offline) must not reopen the sheet straight away

/** True while the sheet is open, or for 2 minutes after it closed. */
export const stressCheckBusy = () => open || Date.now() - closedAt < config.stressCheckPauseMs;

export function openStressCheck({ api, store, toast, navigate }) {
  if (open) return;
  open = true;
  let answered = false;
  let offerHardDay = false;
  let timer = null;
  const error = el("p", { class: "form-error", role: "alert", hidden: true });
  const body = el("div", { class: "stress-check-body" });
  const dialog = el("dialog", { class: "sheet stress-check", "aria-labelledby": "stress-check-title" }, [
    petImage({ emote: 28, name: store.state.model?.pet?.name, colour: store.state.model?.pet?.colour, size: "small" }),
    el("h2", { id: "stress-check-title" }, copy.stressCheck.title),
    body,
    error,
  ]);

  async function send(answer) {
    answered = true;
    for (const b of dialog.querySelectorAll("button")) b.disabled = true;
    try {
      const r = await api.stressCheck(answer);
      offerHardDay = !!r?.offerHardDayNudge;
      return true;
    } catch (err) {
      answered = false;
      error.textContent = err?.status ? err.message : copy.errors.connect;
      error.hidden = false;
      for (const b of dialog.querySelectorAll("button")) b.disabled = false;
      return false;
    }
  }

  async function choose(answer) {
    if (!(await send(answer))) return;
    if (answer !== "not_now") toast?.(copy.stressCheck.saved);
    dialog.close();
  }

  // Breathe with BOBO: 1 minute (in 4 s, out 6 s), then back to Home. It counts as this check's answer.
  async function breathe() {
    if (!(await send("not_now"))) return;
    const started = Date.now();
    const phase = el("p", { class: "breathe-phase", "aria-live": "polite" });
    const left = el("p", { class: "muted" });
    const circle = el("div", { class: "breathe-circle", "aria-hidden": "true" });
    const stop = el("button", { class: "btn", type: "button", onclick: () => dialog.close() }, copy.stressCheck.stop);
    body.replaceChildren(circle, phase, left, el("div", { class: "actions" }, stop));
    let last = "";
    const tick = () => {
      const s = breathePhase((Date.now() - started) / 1000);
      if (s.phase !== last) { phase.textContent = s.phase; last = s.phase; } // announce only when it changes
      left.textContent = copy.stressCheck.secondsLeft(s.left);
      circle.dataset.phase = s.phase === "Breathe in" ? "in" : "out";
      if (s.phase === "Done") {
        clearInterval(timer);
        dialog.close();
        navigate?.("/home");
      }
    };
    tick();
    timer = setInterval(tick, config.breatheTickMs);
    stop.focus();
  }

  body.replaceChildren(
    el("div", { class: "actions chips-row", role: "group", "aria-label": copy.stressCheck.question },
      copy.stressCheck.chips.map((c) => el("button", { class: "btn chip", type: "button", onclick: () => choose(c.answer) }, c.label))),
    el("div", { class: "actions" }, [
      el("button", { class: "btn", type: "button", onclick: breathe }, copy.stressCheck.breathe),
      el("button", { class: "btn", type: "button", onclick: () => choose("not_now") }, copy.stressCheck.notNow),
    ]),
  );

  dialog.addEventListener("close", async () => {
    clearInterval(timer);
    dialog.remove();
    if (!answered) await send("not_now").catch(() => {}); // closed with Esc: that's a Not now
    open = false;
    closedAt = Date.now();
    store.load({ userId: store.state.model?.user?.id });
    if (offerHardDay) openHardDaySheet({ api, toast });
  });
  document.body.append(dialog);
  dialog.showModal();
  dialog.querySelector(".chip")?.focus();
}
