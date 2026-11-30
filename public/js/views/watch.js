// S15 watch simulator, P0-lite (prompt 4-A; PRD F09; App Flow S15). Labelled "simulated".
// Desktop: beside the phone. Phone: opens from the ⌚ toggle on Home. It renders from the SAME store as the
// phone, so Done on the watch updates the phone at once and the other way round (PRD F09 "done when").
import { el } from "../dom.js";
import { WATCH_LATER_MINUTES, watchModel } from "../reminder_rules.js";
import { petImage } from "./pet_figure.js";

export const showWatch = (state) => !!(state.user && state.has_pet);

export function mountWatch(container, { api, store, toast }) {
  const status = el("p", { class: "visually-hidden", role: "status" });

  async function act(button, fn) {
    button.disabled = true;
    const r = await fn();
    button.disabled = false;
    status.textContent = r?.error ? r.error : "Done";
    if (r?.error) toast?.(r.error);
  }

  function draw() {
    const w = watchModel(store.state.model);
    if (!w) {
      container.replaceChildren(el("p", { class: "watch-label" }, ["Watch ", el("span", { class: "demo-badge" }, "simulated")]));
      return;
    }
    const reminder = w.reminder
      ? el("section", { class: "watch-reminder", "aria-label": "Reminder" }, [
          el("p", {}, w.reminder.text),
          el("div", { class: "watch-actions" }, [
            el("button", { class: "btn primary", type: "button", onclick: (e) => act(e.currentTarget, () => store.respondReminder(w.reminder.type, "done")) }, "Done"),
            el("button", { class: "btn", type: "button", onclick: (e) => act(e.currentTarget, () => store.respondReminder(w.reminder.type, "later", WATCH_LATER_MINUTES)) }, "Later"),
          ]),
        ])
      : null;
    const nudges = w.nudges.length
      ? el("ul", { class: "watch-nudges", "aria-label": "Friend nudges" }, w.nudges.map((n) =>
          el("li", {}, [
            el("p", {}, n.text),
            el("button", { class: "btn", type: "button", onclick: (e) => act(e.currentTarget, async () => {
              try {
                await api.sendHug(n.from); // TRD §8: POST /api/nudges { to, type: "hug" }
                await api.readNudge(n.id); // answered on the watch: it leaves the phone too
                await store.load({ userId: store.state.model?.user?.id });
                toast?.("Hug sent 🤗");
                return { ok: true };
              } catch (err) {
                return { error: err?.status ? err.message : "Couldn't connect. Try again." };
              }
            }) }, "Send hug"),
          ])))
      : null;
    // replaceChildren() would print a null as the word "null", so empty parts are left out.
    container.replaceChildren(...[
      el("h2", { class: "watch-label", id: "watch-title" }, ["Watch ", el("span", { class: "demo-badge" }, w.label)]),
      el("div", { class: "watch-face" }, [
        petImage({ emote: w.emote, name: w.name, colour: w.colour, size: "small" }),
        el("p", { class: "watch-hp" }, [el("span", { class: "visually-hidden" }, "HP "), `♥ ${w.hpText}`]),
      ]),
      reminder ?? el("p", { class: "empty" }, "No reminders"),
      nudges,
      status,
    ].filter(Boolean));
  }

  store.subscribe(draw);
  draw();
}
