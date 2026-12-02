// S15 watch simulator, P0-lite (prompt 4-A; PRD F09; App Flow S15). Labelled "simulated".
// Desktop: beside the phone. Phone: opens from the ⌚ toggle on Home. It renders from the SAME store as the
// phone, so Done on the watch updates the phone at once and the other way round (PRD F09 "done when").
import { copy } from "../copy.js";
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
    status.textContent = r?.error ? r.error : copy.watch.done;
    if (r?.error) toast?.(r.error);
  }

  function draw() {
    const w = watchModel(store.state.model);
    if (!w) {
      container.replaceChildren(el("p", { class: "watch-label" }, [copy.watch.title, el("span", { class: "demo-badge" }, copy.watch.simulated)]));
      return;
    }
    const reminder = w.reminder
      ? el("section", { class: "watch-reminder", "aria-label": copy.watch.reminder }, [
          el("p", {}, w.reminder.text),
          el("div", { class: "watch-actions" }, [
            el("button", { class: "btn primary", type: "button", onclick: (e) => act(e.currentTarget, () => store.respondReminder(w.reminder.type, "done")) }, copy.watch.done),
            el("button", { class: "btn", type: "button", onclick: (e) => act(e.currentTarget, () => store.respondReminder(w.reminder.type, "later", WATCH_LATER_MINUTES)) }, copy.watch.later),
          ]),
        ])
      : null;
    const nudges = w.nudges.length
      ? el("ul", { class: "watch-nudges", "aria-label": copy.watch.nudges }, w.nudges.map((n) =>
          el("li", {}, [
            el("p", {}, n.text),
            el("button", { class: "btn", type: "button", onclick: (e) => act(e.currentTarget, async () => {
              try {
                await api.sendHug(n.from); // TRD §8: POST /api/nudges { to, type: "hug" }
                await api.readNudge(n.id); // answered on the watch: it leaves the phone too
                await store.load({ userId: store.state.model?.user?.id });
                toast?.(copy.careCircle.hugSent);
                return { ok: true };
              } catch (err) {
                return { error: err?.status ? err.message : copy.errors.connect };
              }
            }) }, copy.watch.sendHug),
          ])))
      : null;
    // replaceChildren() would print a null as the word "null", so empty parts are left out.
    container.replaceChildren(...[
      el("h2", { class: "watch-label", id: "watch-title" }, [copy.watch.title, el("span", { class: "demo-badge" }, w.label)]),
      el("div", { class: "watch-face" }, [
        petImage({ emote: w.emote, name: w.name, colour: w.colour, size: "small" }),
        el("p", { class: "watch-hp" }, [el("span", { class: "visually-hidden" }, copy.watch.hp), copy.watch.hpText(w.hpText)]),
      ]),
      reminder ?? el("p", { class: "empty" }, copy.watch.none),
      nudges,
      status,
    ].filter(Boolean));
  }

  store.subscribe(draw);
  draw();
}
